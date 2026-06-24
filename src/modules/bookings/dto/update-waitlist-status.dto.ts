import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateWaitlistStatusDto {
  @ApiProperty({
    enum: ['waiting', 'notified', 'booked', 'expired'],
    description: 'New status for the waitlist entry',
  })
  @IsEnum(['waiting', 'notified', 'booked', 'expired'])
  status: 'waiting' | 'notified' | 'booked' | 'expired';
}
