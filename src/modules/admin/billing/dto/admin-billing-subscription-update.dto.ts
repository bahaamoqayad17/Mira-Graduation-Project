import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsObject, IsOptional } from 'class-validator';

export class AdminBillingSubscriptionUpdateDto {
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

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  cancelAtPeriodEnd?: boolean;

  @ApiPropertyOptional({
    description: 'Flat metadata object merged into the existing subscription metadata',
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, string>;
}
