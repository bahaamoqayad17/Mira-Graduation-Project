import { ApiProperty } from '@nestjs/swagger';

export class AdminBillingBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class AdminBillingSubscriptionCardDto {
  @ApiProperty({ required: false, nullable: true })
  brand?: string | null;

  @ApiProperty({ required: false, nullable: true })
  last4?: string | null;
}

export class AdminBillingSubscriptionItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminBillingBusinessDto })
  business: AdminBillingBusinessDto;

  @ApiProperty()
  status: string;

  @ApiProperty()
  mrr: number;

  @ApiProperty()
  billableProvidersCount: number;

  @ApiProperty()
  providerSeatAmountUsd: number;

  @ApiProperty()
  usageAmountPerConfirmedBookingUsd: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  interval: string;

  @ApiProperty({ required: false, nullable: true })
  currentPeriodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  currentPeriodEnd?: string | null;

  @ApiProperty()
  cancelAtPeriodEnd: boolean;

  @ApiProperty({ required: false, nullable: true })
  lastPaymentStatus?: string | null;

  @ApiProperty({ required: false, nullable: true })
  autoChargeReadyAt?: string | null;

  @ApiProperty({ type: AdminBillingSubscriptionCardDto, required: false, nullable: true })
  paymentMethodCard?: AdminBillingSubscriptionCardDto | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminBillingSubscriptionsResponseDto {
  @ApiProperty({ type: [AdminBillingSubscriptionItemDto] })
  data: AdminBillingSubscriptionItemDto[];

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
