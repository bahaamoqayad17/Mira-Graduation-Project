import { ApiProperty } from '@nestjs/swagger';

export class AdminRevenueTrialItemDto {
  @ApiProperty()
  businessId: string;

  @ApiProperty()
  businessName: string;

  @ApiProperty()
  subscriptionId: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  ageDays: number;

  @ApiProperty({ required: false, nullable: true })
  currentPeriodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  currentPeriodEnd?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminRevenueTrialsResponseDto {
  @ApiProperty()
  activeTrials: number;

  @ApiProperty()
  trialBusinesses: number;

  @ApiProperty()
  overdueTrials: number;

  @ApiProperty()
  convertedBusinessesEstimate: number;

  @ApiProperty()
  trialToPaidConversionRateEstimate: number;

  @ApiProperty()
  averageTrialAgeDays: number;

  @ApiProperty({ type: [AdminRevenueTrialItemDto] })
  data: AdminRevenueTrialItemDto[];

  @ApiProperty()
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };

  @ApiProperty()
  hasEstimatedMetrics: boolean;
}
