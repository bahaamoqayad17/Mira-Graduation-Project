import { ApiProperty } from '@nestjs/swagger';

export class AdminProviderTopServiceDto {
  @ApiProperty()
  serviceId: string;

  @ApiProperty()
  serviceName: string;

  @ApiProperty()
  bookingCount: number;
}

export class AdminProviderPerformanceResponseDto {
  @ApiProperty()
  providerId: string;

  @ApiProperty({ required: false, nullable: true })
  periodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  periodEnd?: string | null;

  @ApiProperty()
  totalBookings: number;

  @ApiProperty()
  confirmedBookings: number;

  @ApiProperty()
  completedBookings: number;

  @ApiProperty()
  cancelledBookings: number;

  @ApiProperty()
  noShowBookings: number;

  @ApiProperty()
  noShowRate: number;

  @ApiProperty()
  revenueGenerated: number;

  @ApiProperty()
  actualRevenueGenerated: number;

  @ApiProperty()
  expectedRevenueGenerated: number;

  @ApiProperty()
  bookedMinutes: number;

  @ApiProperty()
  availableMinutesEstimate: number;

  @ApiProperty()
  utilizationEstimate: number;

  @ApiProperty()
  repeatCustomers: number;

  @ApiProperty({ type: [AdminProviderTopServiceDto] })
  mostBookedServices: AdminProviderTopServiceDto[];
}
