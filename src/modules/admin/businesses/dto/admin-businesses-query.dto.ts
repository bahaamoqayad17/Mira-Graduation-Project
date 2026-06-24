import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminBusinessesQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({
    enum: ['setup', 'active', 'paused', 'suspended', 'churned'],
  })
  @IsOptional()
  @IsIn(['setup', 'active', 'paused', 'suspended', 'churned'])
  status?: 'setup' | 'active' | 'paused' | 'suspended' | 'churned';

  @ApiPropertyOptional({
    enum: ['pending_setup', 'active', 'paused', 'inactive', 'degraded'],
  })
  @IsOptional()
  @IsIn(['pending_setup', 'active', 'paused', 'inactive', 'degraded'])
  miraStatus?: 'pending_setup' | 'active' | 'paused' | 'inactive' | 'degraded';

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

  @ApiPropertyOptional({
    enum: [
      'createdAt',
      'name',
      'lastActivityAt',
      'bookingsThisMonth',
      'conversationsThisMonth',
      'messagesThisMonth',
      'mrr',
    ],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn([
    'createdAt',
    'name',
    'lastActivityAt',
    'bookingsThisMonth',
    'conversationsThisMonth',
    'messagesThisMonth',
    'mrr',
  ])
  sortBy?:
    | 'createdAt'
    | 'name'
    | 'lastActivityAt'
    | 'bookingsThisMonth'
    | 'conversationsThisMonth'
    | 'messagesThisMonth'
    | 'mrr' = 'createdAt';
}
