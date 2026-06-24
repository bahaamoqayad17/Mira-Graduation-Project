import { ApiProperty } from '@nestjs/swagger';
import { AdminBillingBusinessDto } from './admin-billing-subscriptions-response.dto';

export class AdminBillingPaymentCustomerDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;
}

export class AdminBillingPaymentBookingDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paymentStatus?: string | null;
}

export class AdminBillingPaymentStripeDto {
  @ApiProperty({ required: false, nullable: true })
  paymentIntentId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  checkoutSessionId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  customerId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paymentMethodId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  receiptUrl?: string | null;
}

export class AdminBillingPaymentItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminBillingBusinessDto })
  business: AdminBillingBusinessDto;

  @ApiProperty({ type: AdminBillingPaymentCustomerDto })
  customer: AdminBillingPaymentCustomerDto;

  @ApiProperty({ type: AdminBillingPaymentBookingDto })
  booking: AdminBillingPaymentBookingDto;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ type: AdminBillingPaymentStripeDto, required: false, nullable: true })
  stripe?: AdminBillingPaymentStripeDto | null;

  @ApiProperty({ required: false, nullable: true })
  refundReason?: string | null;

  @ApiProperty()
  retrySupported: boolean;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminBillingPaymentsResponseDto {
  @ApiProperty({ type: [AdminBillingPaymentItemDto] })
  data: AdminBillingPaymentItemDto[];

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
