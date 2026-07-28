import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { AdminListQueryDto } from '../../common/dto';

function parseBoolean(value: unknown): boolean | unknown {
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

export class AdminConversationsQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional({ enum: ['sms', 'dashboard', 'whatsapp'] })
  @IsOptional()
  @IsIn(['sms', 'dashboard', 'whatsapp'])
  channel?: 'sms' | 'dashboard' | 'whatsapp';

  @ApiPropertyOptional({ enum: ['active', 'resolved', 'archived'] })
  @IsOptional()
  @IsIn(['active', 'resolved', 'archived'])
  status?: 'active' | 'resolved' | 'archived';

  @ApiPropertyOptional({
    enum: ['unreviewed', 'reviewed', 'needs_follow_up'],
  })
  @IsOptional()
  @IsIn(['unreviewed', 'reviewed', 'needs_follow_up'])
  reviewStatus?: 'unreviewed' | 'reviewed' | 'needs_follow_up';

  @ApiPropertyOptional()
  @Transform(({ value }) => parseBoolean(value))
  @IsOptional()
  @IsBoolean()
  escalated?: boolean;

  @ApiPropertyOptional({
    enum: [
      'createdAt',
      'lastMessageAt',
      'aiCostUsd',
      'aiTotalTokens',
      'messageCount',
    ],
    default: 'lastMessageAt',
  })
  @IsOptional()
  @IsIn([
    'createdAt',
    'lastMessageAt',
    'aiCostUsd',
    'aiTotalTokens',
    'messageCount',
  ])
  sortBy?:
    | 'createdAt'
    | 'lastMessageAt'
    | 'aiCostUsd'
    | 'aiTotalTokens'
    | 'messageCount' = 'lastMessageAt';
}
