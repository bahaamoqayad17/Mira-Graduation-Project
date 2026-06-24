import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminSupportQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional({
    enum: ['open', 'reviewing', 'resolved', 'closed'],
  })
  @IsOptional()
  @IsIn(['open', 'reviewing', 'resolved', 'closed'])
  status?: 'open' | 'reviewing' | 'resolved' | 'closed';

  @ApiPropertyOptional({
    enum: ['low', 'medium', 'high', 'critical'],
  })
  @IsOptional()
  @IsIn(['low', 'medium', 'high', 'critical'])
  severity?: 'low' | 'medium' | 'high' | 'critical';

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

  @ApiPropertyOptional({
    enum: ['createdAt', 'severity', 'status'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'severity', 'status'])
  sortBy?: 'createdAt' | 'severity' | 'status' = 'createdAt';
}
