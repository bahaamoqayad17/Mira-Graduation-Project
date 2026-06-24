import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class AdminGuestsQueryDto {
  private static parseBoolean(value: unknown): boolean | unknown {
    if (typeof value !== 'string') {
      return value;
    }

    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) {
      return true;
    }
    if (['false', '0', 'no', 'off'].includes(normalized)) {
      return false;
    }

    return value;
  }

  @ApiPropertyOptional({ default: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 25, maximum: 100 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 25;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;

  @ApiPropertyOptional()
  @Transform(({ value }) => AdminGuestsQueryDto.parseBoolean(value))
  @IsOptional()
  @IsBoolean()
  vip?: boolean;

  @ApiPropertyOptional({
    enum: [
      'createdAt',
      'name',
      'lastBookingAt',
      'lastConversationAt',
      'totalBookings',
      'totalConversations',
    ],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn([
    'createdAt',
    'name',
    'lastBookingAt',
    'lastConversationAt',
    'totalBookings',
    'totalConversations',
  ])
  sortBy?:
    | 'createdAt'
    | 'name'
    | 'lastBookingAt'
    | 'lastConversationAt'
    | 'totalBookings'
    | 'totalConversations' = 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDirection?: 'asc' | 'desc' = 'desc';
}
