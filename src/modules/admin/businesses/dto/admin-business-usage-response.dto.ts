import { ApiProperty } from '@nestjs/swagger';

export class AdminBusinessUsageResponseDto {
  @ApiProperty()
  window: 'current_month';

  @ApiProperty({ required: false, nullable: true })
  periodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  periodEnd?: string | null;

  @ApiProperty()
  bookingsThisMonth: number;

  @ApiProperty()
  confirmedBookingsThisMonth: number;

  @ApiProperty()
  conversationsThisMonth: number;

  @ApiProperty()
  messagesThisMonth: number;

  @ApiProperty()
  aiResolvedConversationsThisMonth: number;

  @ApiProperty()
  aiResolutionRateEstimate: number;

  @ApiProperty()
  aiTokensThisMonth: number;

  @ApiProperty()
  aiCostThisMonth: number;

  @ApiProperty()
  aiEstimatedCostUsdThisMonth: number;

  @ApiProperty()
  baseSubscriptionAmountUsd: number;

  @ApiProperty()
  billableProvidersCount: number;

  @ApiProperty()
  providerSeatAmountUsd: number;

  @ApiProperty()
  providerSeatChargeUsd: number;

  @ApiProperty()
  confirmedBookingUsageAmountUsd: number;

  @ApiProperty()
  usageRevenueEstimateUsd: number;

  @ApiProperty()
  estimatedUsageRevenueUsd: number;

  @ApiProperty()
  totalEstimatedMonthlyRevenueUsd: number;

  @ApiProperty()
  estimatedTotalMonthlyRevenueUsd: number;
}
