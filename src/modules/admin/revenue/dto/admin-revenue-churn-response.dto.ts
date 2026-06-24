import { ApiProperty } from '@nestjs/swagger';

export class AdminRevenueChurnTrendPointDto {
  @ApiProperty()
  month: string;

  @ApiProperty()
  churnedBusinesses: number;

  @ApiProperty()
  churnedMrrUsd: number;
}

export class AdminRevenueChurnItemDto {
  @ApiProperty()
  businessId: string;

  @ApiProperty()
  businessName: string;

  @ApiProperty({ required: false, nullable: true })
  subscriptionId?: string | null;

  @ApiProperty()
  status: string;

  @ApiProperty()
  mrr: number;

  @ApiProperty()
  churnType: 'churned' | 'at_risk';

  @ApiProperty({ required: false, nullable: true })
  churnedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  currentPeriodEnd?: string | null;
}

export class AdminRevenueChurnResponseDto {
  @ApiProperty()
  churnedBusinesses: number;

  @ApiProperty()
  churnedSubscriptions: number;

  @ApiProperty()
  churnedMrrUsd: number;

  @ApiProperty()
  atRiskSubscriptions: number;

  @ApiProperty()
  atRiskMrrUsd: number;

  @ApiProperty()
  churnRate: number;

  @ApiProperty({ type: [AdminRevenueChurnTrendPointDto] })
  trends: AdminRevenueChurnTrendPointDto[];

  @ApiProperty({ type: [AdminRevenueChurnItemDto] })
  data: AdminRevenueChurnItemDto[];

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
