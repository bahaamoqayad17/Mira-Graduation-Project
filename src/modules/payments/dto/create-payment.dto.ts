import { IsString, IsNumber, IsOptional, IsEnum, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePaymentDto {
  @ApiProperty()
  @IsString()
  booking: string;

  @ApiProperty()
  @IsString()
  customer: string;

  @ApiProperty({ example: 50.0 })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ example: 'USD', required: false })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({
    enum: ['pending', 'succeeded', 'failed', 'refunded'],
    required: false,
  })
  @IsOptional()
  @IsEnum(['pending', 'succeeded', 'failed', 'refunded'])
  status?: string;
}
