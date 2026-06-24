import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { MemberDocument } from '../../modules/users/schemas/member.schema';

/**
 * Custom decorator to extract member information from request
 * Requires MemberRolesGuard to be used before this decorator
 */
export const GetMember = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): MemberDocument => {
    const request = ctx.switchToHttp().getRequest();
    return request.member;
  },
);
