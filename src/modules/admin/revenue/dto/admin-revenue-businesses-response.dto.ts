import { ApiProperty } from '@nestjs/swagger';

export class AdminRevenueBusinessSubscriptionDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;

  @ApiProperty()
  mrr: number;

  @ApiProperty()
  usageAmountPerConfirmedBookingUsd: number;

  @ApiProperty()
  billableProvidersCount: number;

  @ApiProperty()
  providerSeatAmountUsd: number;

  @ApiProperty({ required: false, nullable: true })
  currentPeriodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  currentPeriodEnd?: string | null;
}

export class AdminRevenueBusinessItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  billableProvidersCount: number;

  @ApiProperty({ type: AdminRevenueBusinessSubscriptionDto })
  subscription: AdminRevenueBusinessSubscriptionDto;

  @ApiProperty()
  confirmedBookings: number;

  @ApiProperty()
  collectedPaymentsUsd: number;

  @ApiProperty()
  estimatedUsageRevenueUsd: number;

  @ApiProperty()
  estimatedTotalRevenueUsd: number;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminRevenueBusinessesResponseDto {
  @ApiProperty({ type: [AdminRevenueBusinessItemDto] })
  data: AdminRevenueBusinessItemDto[];

  @ApiProperty()
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
