import { ApiProperty } from '@nestjs/swagger';

export class AdminRevenueSummaryMetricsDto {
  @ApiProperty()
  mrr: number;

  @ApiProperty()
  arr: number;

  @ApiProperty()
  activeSubscriptions: number;

  @ApiProperty()
  revenueBusinesses: number;

  @ApiProperty()
  billableProviders: number;

  @ApiProperty()
  averageRevenuePerBusinessUsd: number;

  @ApiProperty()
  averageRevenuePerProviderUsd: number;

  @ApiProperty()
  baseSubscriptionRevenueUsd: number;

  @ApiProperty()
  usageRevenueUsd: number;

  @ApiProperty()
  totalEstimatedRevenueUsd: number;

  @ApiProperty()
  newMrrUsd: number;

  @ApiProperty()
  expansionMrrUsd: number;

  @ApiProperty()
  churnedMrrUsd: number;

  @ApiProperty()
  netNewMrrUsd: number;

  @ApiProperty()
  churnRate: number;

  @ApiProperty()
  trialToPaidConversionRateEstimate: number;
}

export class AdminRevenueSummaryResponseDto {
  @ApiProperty({ type: AdminRevenueSummaryMetricsDto })
  metrics: AdminRevenueSummaryMetricsDto;

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;

  @ApiProperty()
  hasEstimatedMetrics: boolean;
}
