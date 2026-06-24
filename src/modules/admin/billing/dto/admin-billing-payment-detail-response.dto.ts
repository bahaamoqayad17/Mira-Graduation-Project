import { ApiProperty } from '@nestjs/swagger';
import {
  AdminBillingPaymentBookingDto,
  AdminBillingPaymentCustomerDto,
  AdminBillingPaymentStripeDto,
} from './admin-billing-payments-response.dto';
import { AdminBillingBusinessDto } from './admin-billing-subscriptions-response.dto';

export class AdminBillingPaymentDetailResponseDto {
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

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}
