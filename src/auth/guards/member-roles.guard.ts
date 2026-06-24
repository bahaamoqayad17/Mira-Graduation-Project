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

    if (!member) {
      throw new ForbiddenException(
        'You are not a member of this business or your membership is not active.',
      );
    }

    // Special case: If user's global role is 'user', check if member role is 'admin'
    if (user.role === 'user') {
      if (member.role === 'owner') {
        // Attach member info to request for use in controllers
        request.member = member;
        return true;
      } else {
        throw new ForbiddenException(
          `Access denied. User role 'user' requires member role 'admin'. Your member role: ${member.role}`,
        );
      }
    }

    // Check if the member has one of the required roles
    const hasRequiredRole = requiredRoles.some((role) => member.role === role);

    if (!hasRequiredRole) {
      throw new ForbiddenException(
        `Access denied. Required role: ${requiredRoles.join(' or ')}. Your role: ${member.role}`,
      );
    }

    // Attach member info to request for use in controllers
    request.member = member;

    return true;
  }
}
