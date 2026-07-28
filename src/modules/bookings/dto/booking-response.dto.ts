import { ApiProperty } from '@nestjs/swagger';

export class BookingResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string;

  @ApiProperty()
  customer: string;

  @ApiProperty()
  provider: string;

  @ApiProperty()
  service: string;

  @ApiProperty()
  startAt: Date;

  @ApiProperty()
  endAt: Date;

  @ApiProperty()
  durationMins: number;

  @ApiProperty()
  status: string;

  @ApiProperty()
  source: string;

  @ApiProperty({ required: false })
  notes?: string;

  @ApiProperty({ required: false, nullable: true })
  checkedInAt?: Date | null;

  @ApiProperty({ required: false, nullable: true })
  checkedOutAt?: Date | null;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  paymentStatus: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
