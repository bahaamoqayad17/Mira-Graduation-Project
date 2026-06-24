import { ApiProperty } from '@nestjs/swagger';
import { AdminBillingBusinessDto, AdminBillingSubscriptionCardDto } from './admin-billing-subscriptions-response.dto';

export class AdminBillingSubscriptionDetailResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminBillingBusinessDto })
  business: AdminBillingBusinessDto;

  @ApiProperty()
  status: string;

  @ApiProperty()
  planCode: string;

  @ApiProperty()
  planName: string;

  @ApiProperty()
  baseAmountUsd: number;

  @ApiProperty()
  billableProvidersCount: number;

  @ApiProperty()
  providerSeatAmountUsd: number;

  @ApiProperty()
  confirmedBookingUsageAmountUsd: number;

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
  canceledAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  stripeCustomerId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paymentMethodId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paymentMethodType?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastPaymentIntentId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastPaymentStatus?: string | null;

  @ApiProperty({ required: false, nullable: true })
  autoChargeReadyAt?: string | null;

  @ApiProperty({ type: AdminBillingSubscriptionCardDto, required: false, nullable: true })
  paymentMethodCard?: AdminBillingSubscriptionCardDto | null;

  @ApiProperty()
  metadata: Record<string, string>;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}
