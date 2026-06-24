import { ApiProperty } from '@nestjs/swagger';

export class PayoutResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false })
  stripePayoutId?: string;

  @ApiProperty({ required: false })
  periodStart?: Date;

  @ApiProperty({ required: false })
  periodEnd?: Date;

  @ApiProperty({ required: false })
  paidAt?: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
