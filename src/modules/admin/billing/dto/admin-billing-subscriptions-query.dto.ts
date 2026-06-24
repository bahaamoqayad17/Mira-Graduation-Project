import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminBillingQueryDto } from './admin-billing-query.dto';

export class AdminBillingSubscriptionsQueryDto extends AdminBillingQueryDto {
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
  status?: string;

  @ApiPropertyOptional({
    enum: ['createdAt', 'currentPeriodEnd', 'status', 'mrr', 'name'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'currentPeriodEnd', 'status', 'mrr', 'name'])
  sortBy?: 'createdAt' | 'currentPeriodEnd' | 'status' | 'mrr' | 'name' =
    'createdAt';
}
