import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ServiceResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string;

  @ApiProperty({ required: false })
  category?: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty()
  durationMins: number;

  @ApiProperty()
  price: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  bufferBeforeMins: number;

  @ApiProperty()
  bufferAfterMins: number;

  @ApiProperty()
  isActive: boolean;

  @ApiPropertyOptional()
  bookingsCount?: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
