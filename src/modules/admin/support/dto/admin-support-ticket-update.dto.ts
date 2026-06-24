import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';

export class AdminSupportTicketUpdateDto {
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
  @IsString()
  issueType?: string;

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high', 'critical'] })
  @IsOptional()
  @IsEnum(['low', 'medium', 'high', 'critical'])
  severity?: 'low' | 'medium' | 'high' | 'critical';

  @ApiPropertyOptional({ enum: ['open', 'reviewing', 'resolved', 'closed'] })
  @IsOptional()
  @IsEnum(['open', 'reviewing', 'resolved', 'closed'])
  status?: 'open' | 'reviewing' | 'resolved' | 'closed';

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sourcePage?: string;
}
