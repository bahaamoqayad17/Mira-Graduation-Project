import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsIn, IsOptional, IsString } from 'class-validator';

export class AdminConversationSupportTicketDto {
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
  @IsIn([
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
  @IsIn(['low', 'medium', 'high', 'critical'])
  severity?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
