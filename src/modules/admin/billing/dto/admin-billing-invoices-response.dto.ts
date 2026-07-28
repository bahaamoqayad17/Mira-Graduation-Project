import { ApiProperty } from '@nestjs/swagger';
import { AdminBillingBusinessDto } from './admin-billing-subscriptions-response.dto';

export class AdminBillingInvoiceProviderItemDto {
  @ApiProperty({ required: false, nullable: true })
  memberId?: string | null;

  @ApiProperty()
  providerName: string;

  @ApiProperty()
  confirmedBookings: number;

  @ApiProperty()
  seatChargeUsd: number;

  @ApiProperty()
  usageChargeUsd: number;

  @ApiProperty()
  totalAmountUsd: number;
}

export class AdminBillingInvoiceItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminBillingBusinessDto })
  business: AdminBillingBusinessDto;

  @ApiProperty()
  subscriptionId: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  baseAmountUsd: number;

  @ApiProperty()
  billableProvidersCount: number;

  @ApiProperty()
  providerSeatAmountUsd: number;

  @ApiProperty()
  providerSeatChargeUsd: number;

  @ApiProperty()
  usageAmountUsd: number;

  @ApiProperty()
  totalAmountUsd: number;

  @ApiProperty()
  confirmedBookings: number;

  @ApiProperty({ type: [AdminBillingInvoiceProviderItemDto] })
  providerBreakdown: AdminBillingInvoiceProviderItemDto[];

  @ApiProperty({ required: false, nullable: true })
  periodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  periodEnd?: string | null;

  @ApiProperty({ required: false, nullable: true })
  servicePeriodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  servicePeriodEnd?: string | null;

  @ApiProperty({ required: false, nullable: true })
  usagePeriodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  usagePeriodEnd?: string | null;

  @ApiProperty()
  estimated: boolean;
}

export class AdminBillingInvoicesResponseDto {
  @ApiProperty({ type: [AdminBillingInvoiceItemDto] })
  data: AdminBillingInvoiceItemDto[];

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
