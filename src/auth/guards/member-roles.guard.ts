import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MEMBER_ROLES_KEY } from '../decorators/member-roles.decorator';
import {
  Member,
  MemberDocument,
} from '../../modules/users/schemas/member.schema';
import { UserDocument } from '../../modules/users/schemas/user.schema';
import {
  buildCanonicalMemberRoles,
  normalizeRequiredMemberRoles,
} from '../utils/member-access.util';

@Injectable()
export class MemberRolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      MEMBER_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no member roles are required, allow access
    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: UserDocument;
      headers: Record<string, string | string[] | undefined>;
      member?: MemberDocument;
    }>();
    const user = request.user;
    const businessId =
      request.headers['x-business-id'] || request.headers['X-Business-ID'];

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    if (!businessId) {
      throw new BadRequestException(
        'X-Business-ID header is required. Please include the business ID in the request headers.',
      );
    }

    // Handle case where header might be an array
    const businessIdString = Array.isArray(businessId)
      ? businessId[0]
      : businessId;

    if (
      typeof businessIdString !== 'string' ||
      businessIdString.trim() === ''
    ) {
      throw new BadRequestException(
        'X-Business-ID header must be a non-empty string.',
      );
    }

    // Find the member record for this user and business
    const member = await this.memberModel
      .findOne({
        user: user._id,
        business: new Types.ObjectId(businessIdString),
        status: 'active',
      })
      .exec();

    if (user.role === 'admin') {
      if (member) {
        request.member = member;
      }
      return true;
    }

    if (!member) {
      throw new ForbiddenException(
        'You are not a member of this business or your membership is not active.',
      );
    }

    const normalizedRequiredRoles = normalizeRequiredMemberRoles(requiredRoles);
    const effectiveMemberRoles = new Set(
      buildCanonicalMemberRoles(member.role, member.isBookableProvider),
    );

    if (effectiveMemberRoles.has('owner')) {
      effectiveMemberRoles.add('provider');
    }

    const hasRequiredRole = normalizedRequiredRoles.some(
      (role) => role !== 'admin' && effectiveMemberRoles.has(role),
    );

    if (!hasRequiredRole) {
      throw new ForbiddenException(
        `Access denied. Required role: ${normalizedRequiredRoles.join(' or ')}. Your role: ${Array.from(effectiveMemberRoles).join(' / ') || 'unknown'}`,
      );
    }

    // Attach member info to request for use in controllers
    request.member = member;

    return true;
  }
}
