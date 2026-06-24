import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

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

export class UpdateSupportTicketDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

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

  @ApiPropertyOptional({ enum: ['open', 'reviewing', 'resolved', 'closed'] })
  @IsOptional()
  @IsEnum(['open', 'reviewing', 'resolved', 'closed'])
  status?: string;

  @ApiPropertyOptional({ type: [String] })
  @Transform(({ value }) => parseJsonArray(value))
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sourcePage?: string;

  @ApiPropertyOptional({ type: Object })
  @Transform(({ value }) => parseJsonObject(value))
  @IsOptional()
  @IsObject()
  context?: Record<string, unknown>;
}
