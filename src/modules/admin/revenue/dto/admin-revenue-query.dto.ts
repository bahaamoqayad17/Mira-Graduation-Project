import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminRevenueQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;

  @ApiPropertyOptional({
    enum: [
      'pending_payment',
      'paid',
      'active',
      'trialing',
      'incomplete',
      'unpaid',
      'past_due',
      'canceled',
      'expired',
      'failed',
      'paused',
    ],
  })
  @IsOptional()
  @IsIn([
    'pending_payment',
    'paid',
    'active',
    'trialing',
    'incomplete',
    'unpaid',
    'past_due',
    'canceled',
    'expired',
    'failed',
    'paused',
  ])
  subscriptionStatus?: string;
}
