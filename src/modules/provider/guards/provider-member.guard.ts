import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Member, MemberDocument } from '../../users/schemas/member.schema';

@Injectable()
export class ProviderMemberGuard implements CanActivate {
  constructor(
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      user?: { _id?: Types.ObjectId | string };
      headers: Record<string, string | string[] | undefined>;
      member?: MemberDocument;
    }>();

    const userId = request.user?._id;
    if (!userId) {
      throw new ForbiddenException('User not authenticated');
    }

    const businessHeader =
      request.headers['x-business-id'] || request.headers['X-Business-ID'];
    const businessId = Array.isArray(businessHeader)
      ? businessHeader[0]
      : businessHeader;

    if (!businessId || typeof businessId !== 'string' || !businessId.trim()) {
      throw new BadRequestException(
        'X-Business-ID header is required for provider APIs',
      );
    }

    if (!Types.ObjectId.isValid(businessId)) {
      throw new BadRequestException('X-Business-ID must be a valid ObjectId');
    }

    const member = await this.memberModel
      .findOne({
        user: new Types.ObjectId(String(userId)),
        business: new Types.ObjectId(businessId),
        status: 'active',
        isBookableProvider: true,
      })
      .exec();

    if (!member) {
      throw new ForbiddenException(
        'You do not have active provider access for this business',
      );
    }

    request.member = member;
    return true;
  }
}
