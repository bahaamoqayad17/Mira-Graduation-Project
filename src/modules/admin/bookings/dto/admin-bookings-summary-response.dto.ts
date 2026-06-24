import { ApiProperty } from '@nestjs/swagger';

export class AdminBookingsSummaryResponseDto {
  @ApiProperty({ required: false, nullable: true })
  periodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  periodEnd?: string | null;

  @ApiProperty()
  totalBookings: number;

  @ApiProperty()
  pendingBookings: number;

  @ApiProperty()
  confirmedBookings: number;

  @ApiProperty()
  completedBookings: number;

  @ApiProperty()
  successfulBookings: number;

  @ApiProperty()
  cancelledBookings: number;

  @ApiProperty()
  noShowBookings: number;

  @ApiProperty()
  failedBookings: number;

  @ApiProperty()
  paidBookings: number;

  @ApiProperty()
  requiresPaymentBookings: number;

  @ApiProperty()
  unpaidBookings: number;

  @ApiProperty()
  refundedBookings: number;

  @ApiProperty()
  bookingConversionRateEstimate: number;

  @ApiProperty()
  revenueFromBookings: number;

  @ApiProperty()
  collectedRevenue: number;
}
