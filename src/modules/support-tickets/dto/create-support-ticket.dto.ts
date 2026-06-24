import {
  ArrayMaxSize,
  IsArray,
  IsEmpty,
  IsEnum,
  IsMongoId,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

function parseJsonArray(value: unknown): unknown {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return value;

  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed : value;
  } catch {
    return value;
  }
}

function parseJsonObject(value: unknown): unknown {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }
  if (typeof value !== 'string') return value;

  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : value;
  } catch {
    return value;
  }
}

export class CreateSupportTicketDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  customer?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  conversation?: string;

  @ApiPropertyOptional({
    enum: ['business', 'provider', 'internal'],
  })
  @IsOptional()
  @IsEnum(['business', 'provider', 'internal'])
  reportedByType?: string;

  @ApiProperty()
  @IsString()
  title: string;

  @ApiProperty()
  @IsString()
  description: string;

  @ApiPropertyOptional({
    enum: [
      'wrong_service',
      'wrong_time',
      'wrong_provider',
      'bad_response',
      'booking_failed',
      'payment_issue',
      'calendar_sync',
      'dashboard_issue',
      'other',
    ],
  })
  @IsOptional()
  @IsEnum([
    'wrong_service',
    'wrong_time',
    'wrong_provider',
    'bad_response',
    'booking_failed',
    'payment_issue',
    'calendar_sync',
    'dashboard_issue',
    'other',
  ])
  issueType?: string;

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high', 'critical'] })
  @IsOptional()
  @IsEnum(['low', 'medium', 'high', 'critical'])
  severity?: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Flexible labels for filtering, such as mira, booking, square.',
  })
  @Transform(({ value }) => parseJsonArray(value))
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({
    description:
      'Frontend screen or route where the issue was reported, such as dashboard/conversations.',
  })
  @IsOptional()
  @IsString()
  sourcePage?: string;

  @ApiPropertyOptional({
    type: Object,
    description:
      'Flexible JSON context with any useful customer, booking, provider, page, or browser hints.',
  })
  @Transform(({ value }) => parseJsonObject(value))
  @IsOptional()
  @IsObject()
  context?: Record<string, unknown>;

  @Transform(() => undefined)
  @IsOptional()
  @IsEmpty()
  attachments?: never;
}
