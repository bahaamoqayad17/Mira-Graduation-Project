import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto/admin-list-query.dto';

export class AdminMiraCentralQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({
    enum: [
      'guest_marketplace',
      'business_setup',
      'support',
      'provider_help',
      'unknown',
    ],
  })
  @IsOptional()
  @IsIn([
    'guest_marketplace',
    'business_setup',
    'support',
    'provider_help',
    'unknown',
  ])
  flow?: string;

  @ApiPropertyOptional({ enum: ['active', 'resolved', 'archived'] })
  @IsOptional()
  @IsIn(['active', 'resolved', 'archived'])
  status?: string;

  @ApiPropertyOptional({ enum: ['sms', 'admin_test'] })
  @IsOptional()
  @IsIn(['sms', 'admin_test'])
  channel?: string;

  @ApiPropertyOptional({ enum: ['twilio_central', 'admin_dashboard'] })
  @IsOptional()
  @IsIn(['twilio_central', 'admin_dashboard'])
  source?: string;

  @ApiPropertyOptional({
    enum: ['createdAt', 'lastMessageAt'],
    default: 'lastMessageAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'lastMessageAt'])
  sortBy?: 'createdAt' | 'lastMessageAt' = 'lastMessageAt';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phoneNumber?: string;
}
