import { ApiProperty } from '@nestjs/swagger';

export class AdminRevenueUsageTrendPointDto {
  @ApiProperty()
  date: string;

  @ApiProperty()
  confirmedBookings: number;

  @ApiProperty()
  estimatedUsageRevenueUsd: number;
}

export class AdminRevenueUsageRevenueResponseDto {
  @ApiProperty()
  confirmedBookings: number;

  @ApiProperty()
  averageUsageAmountPerConfirmedBookingUsd: number;

  @ApiProperty()
  estimatedUsageRevenueUsd: number;

  @ApiProperty()
  averageUsageRevenuePerRevenueBusinessUsd: number;

  @ApiProperty({ type: [AdminRevenueUsageTrendPointDto] })
  trends: AdminRevenueUsageTrendPointDto[];

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;

  @ApiProperty()
  hasEstimatedMetrics: boolean;
}
