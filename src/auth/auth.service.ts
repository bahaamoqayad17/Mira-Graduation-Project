import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from '../modules/users/schemas/user.schema';
import { Member, MemberDocument } from '../modules/users/schemas/member.schema';
import {
  Business,
  BusinessDocument,
} from '../modules/businesses/schemas/business.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Types } from 'mongoose';
import { buildCanonicalMemberRoles } from './utils/member-access.util';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    private jwtService: JwtService,
  ) {}

  async validateUser(
    email: string,
    password: string,
  ): Promise<UserDocument | null> {
    const user = await this.userModel.findOne({ email }).select('+password');
    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    if (user.status !== 'active') {
      throw new UnauthorizedException('Account is disabled');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    return user;
  }

  async register(registerDto: RegisterDto) {
    // Check if user already exists
    const existingUser = await this.userModel.findOne({
      email: registerDto.email.toLowerCase(),
    });
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Create new user
    const user = new this.userModel({
      ...registerDto,
      email: registerDto.email.toLowerCase(),
      role: registerDto.role || 'user',
    });

    await user.save();

    // Generate JWT token
    const payload = {
      email: user.email,
      sub: user._id.toString(),
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        mobile_number: user.mobile_number,
        role: user.role,
      },
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Use loginWithUser to get businesses as well
    return this.loginWithUser(user);
  }

  async loginWithUser(user: UserDocument) {
    const payload = {
      email: user.email,
      sub: user._id.toString(),
      role: user.role,
    };

    const members = await this.memberModel
      .find({
        user: user._id,
        status: 'active',
      })
      .populate('business', 'name email logoUrl status business_type timezone currency')
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean()
      .exec();

    const memberships = members
      .map((member: any) => this.mapMembership(member))
      .filter(
        (
          membership,
        ): membership is NonNullable<ReturnType<AuthService['mapMembership']>> =>
          Boolean(membership),
      );

    const ownerBusinesses = memberships.filter(
      (membership) => membership.availableRoles.includes('owner'),
    );
    const providerBusinesses = memberships.filter(
      (membership) => membership.availableRoles.includes('provider'),
    );
    const isSuperAdmin = this.isSuperAdmin(user.role);
    const availableRoles = this.buildAvailableRoles({
      isSuperAdmin,
      ownerBusinessesCount: ownerBusinesses.length,
      providerBusinessesCount: providerBusinesses.length,
    });
    const defaultRole = this.resolveDefaultRole({
      isSuperAdmin,
      ownerBusinessesCount: ownerBusinesses.length,
      providerBusinessesCount: providerBusinesses.length,
    });
    const defaultRoute = this.resolveDefaultRoute({
      isSuperAdmin,
      ownerBusinessesCount: ownerBusinesses.length,
      providerBusinessesCount: providerBusinesses.length,
    });
    const firstBusinessId = memberships[0]?.id;

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        mobile_number: user.mobile_number,
        role: user.role,
      },
      access: {
        platformRole: isSuperAdmin ? 'admin' : 'user',
        isSuperAdmin,
        availableRoles,
        defaultRole,
        defaultRoute,
        memberships,
        ownerBusinesses,
        providerBusinesses,
      },
      business: firstBusinessId,
      businesses: memberships,
    };
  }

  private isSuperAdmin(role: string | undefined | null): boolean {
    return role === 'admin';
  }

  private mapMembership(member: any):
    | {
        id: string;
        name: string;
        email: string;
        logoUrl?: string;
        status: string;
        business_type: string;
        memberId: string;
        effectiveRole: 'owner' | 'provider';
        availableRoles: Array<'owner' | 'provider'>;
        rawMemberRole: string;
        permissions: string[];
        isBookableProvider: boolean;
        providerDisplayName: string | null;
        timezone?: string;
        currency?: string;
      }
    | null {
    const business = member.business;
    if (!business?._id) {
      return null;
    }

    const availableRoles = this.resolveAvailableMemberRoles(member);
    if (availableRoles.length === 0) {
      return null;
    }

    const effectiveRole = availableRoles.includes('owner')
      ? 'owner'
      : 'provider';

    return {
      id: String(business._id),
      name: business.name ?? 'Business',
      email: business.email ?? '',
      logoUrl: business.logoUrl,
      status: business.status ?? 'active',
      business_type: business.business_type ?? 'business',
      memberId: String(member._id),
      effectiveRole,
      availableRoles,
      rawMemberRole: member.role,
      permissions: Array.isArray(member.permissions) ? member.permissions : [],
      isBookableProvider: member.isBookableProvider !== false,
      providerDisplayName: member.providerDisplayName ?? null,
      timezone: business.timezone ?? 'UTC',
      currency: business.currency ?? 'USD',
    };
  }

  private resolveAvailableMemberRoles(
    member: Pick<MemberDocument, 'role' | 'isBookableProvider'> | any,
  ): Array<'owner' | 'provider'> {
    return buildCanonicalMemberRoles(member.role, member.isBookableProvider);
  }

  private buildAvailableRoles(params: {
    isSuperAdmin: boolean;
    ownerBusinessesCount: number;
    providerBusinessesCount: number;
  }): Array<'admin' | 'owner' | 'provider'> {
    const roles: Array<'admin' | 'owner' | 'provider'> = [];

    if (params.isSuperAdmin) {
      roles.push('admin');
    }
    if (params.ownerBusinessesCount > 0) {
      roles.push('owner');
    }
    if (params.providerBusinessesCount > 0) {
      roles.push('provider');
    }

    return roles;
  }

  private resolveDefaultRole(params: {
    isSuperAdmin: boolean;
    ownerBusinessesCount: number;
    providerBusinessesCount: number;
  }): 'admin' | 'owner' | 'provider' | null {
    if (params.isSuperAdmin) {
      return 'admin';
    }
    if (params.ownerBusinessesCount > 0) {
      return 'owner';
    }
    if (params.providerBusinessesCount > 0) {
      return 'provider';
    }

    return null;
  }

  private resolveDefaultRoute(params: {
    isSuperAdmin: boolean;
    ownerBusinessesCount: number;
    providerBusinessesCount: number;
  }): string | null {
    if (params.isSuperAdmin) {
      return '/admin';
    }

    if (params.ownerBusinessesCount > 0) {
      return '/dashboard';
    }

    if (params.providerBusinessesCount > 0) {
      return '/provider';
    }

    return null;
  }

  async getProfile(userId: string) {
    const member = await this.memberModel
      .findOne({ user: userId })
      .populate('user')
      .select('-user.password')
      .exec();

    if (member) {
      return member;
    }

    const user = await this.userModel
      .findById(userId)
      .select('-password')
      .exec();

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const updates: Record<string, string> = {};

    if (dto.name !== undefined) {
      updates.name = dto.name;
    }

    if (Object.keys(updates).length === 0) {
      throw new BadRequestException('No profile fields provided to update');
    }

    const user = await this.userModel
      .findByIdAndUpdate(userId, { $set: updates }, { new: true })
      .select('-password')
      .exec();

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.userModel.findById(userId).select('+password');
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      dto.current_password,
      user.password,
    );
    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (dto.current_password === dto.new_password) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    user.password = dto.new_password;
    await user.save();

    return { message: 'Password changed successfully' };
  }
}
