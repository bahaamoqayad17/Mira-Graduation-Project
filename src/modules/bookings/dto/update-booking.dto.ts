import { PartialType } from '@nestjs/swagger';
import { CreateBookingDto } from './create-booking.dto';
import { IsOptional, IsEnum, IsDate } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateBookingDto extends PartialType(CreateBookingDto) {
  @ApiProperty({
    enum: ['unpaid', 'requires_payment', 'paid', 'refunded'],
    required: false,
  })
  @IsOptional()
  @IsEnum(['unpaid', 'requires_payment', 'paid', 'refunded'])
  paymentStatus?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  endAt?: Date;
}
