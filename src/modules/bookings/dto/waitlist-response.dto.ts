import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WaitlistResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string | object;

  @ApiProperty()
  customer: string | object;

  @ApiProperty()
  service: string | object;

  @ApiPropertyOptional()
  provider?: string | object;

  @ApiPropertyOptional()
  preferredDate?: Date;

  @ApiPropertyOptional({ type: [String] })
  preferredTimeRanges?: string[];

  @ApiPropertyOptional()
  note?: string;

  @ApiProperty({
    description: 'Position in the list (lower = higher priority)',
  })
  order: number;

  @ApiProperty({ enum: ['waiting', 'notified', 'booked', 'expired'] })
  status: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
