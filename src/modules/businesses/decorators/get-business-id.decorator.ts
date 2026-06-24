import {
  createParamDecorator,
  ExecutionContext,
  BadRequestException,
} from '@nestjs/common';
import { Types } from 'mongoose';

/**
 * Custom decorator to extract X-Business-ID from request headers
 * Throws BadRequestException if header is missing or invalid
 */
export const GetBusinessId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): Types.ObjectId | undefined => {
    const request = ctx.switchToHttp().getRequest();
    const headers = request.headers as Record<
      string,
      string | string[] | undefined
    >;
    const businessId = headers['x-business-id'] || headers['X-Business-ID'];

    if (!businessId) {
      throw new BadRequestException(
        'X-Business-ID header is required. Please include the business ID in the request headers.',
      );
    }

    // Handle case where header might be an array (shouldn't happen, but TypeScript doesn't know)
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

    return new Types.ObjectId(businessIdString.trim());
  },
);
