import { ApiProperty } from '@nestjs/swagger';

export class PaymentResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string;

  @ApiProperty()
  booking: string;

  @ApiProperty()
  customer: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false })
  stripe?: {
    paymentIntentId?: string;
    checkoutSessionId?: string;
    customerId?: string;
    paymentMethodId?: string;
    receiptUrl?: string;
  };

  @ApiProperty({ required: false })
  refundReason?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
