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

    // Get all businesses the user belongs to
    const member = await this.memberModel
      .findOne({
        user: user._id,
        status: 'active',
      })
      .populate('user')
      .exec();

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        mobile_number: user.mobile_number,
        role: user.role,
      },
      business: member ? member.business : undefined,
    };
  }

  async getProfile(userId: string) {
    const user = await this.memberModel
      .findOne({
        user: userId,
      })
      .populate('user', 'name email mobile_number bio');
    console.log({ user });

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
