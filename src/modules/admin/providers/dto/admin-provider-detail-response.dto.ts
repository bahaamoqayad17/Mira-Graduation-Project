import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  AdminProviderBusinessDto,
  AdminProviderUserDto,
} from './admin-providers-response.dto';

export class AdminProviderServiceSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  price: number;

  @ApiProperty()
  durationMins: number;

  @ApiProperty()
  currency: string;
}

export class AdminProviderQuickMetricsDto {
  @ApiProperty()
  totalBookings: number;

  @ApiProperty()
  completedBookings: number;

  @ApiProperty()
  cancelledBookings: number;

  @ApiProperty()
  noShowBookings: number;

  @ApiProperty()
  revenueGenerated: number;

  @ApiProperty()
  actualRevenueGenerated: number;

  @ApiProperty()
  expectedRevenueGenerated: number;

  @ApiProperty()
  repeatCustomers: number;

  @ApiProperty({ required: false, nullable: true })
  lastBookingAt?: string | null;
}

export class AdminProviderRecentActivityItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  bookingId: string;

  @ApiProperty()
  type: string;

  @ApiProperty({ required: false, nullable: true })
  occurredAt?: string | null;

  @ApiProperty()
  title: string;

  @ApiProperty({ required: false, nullable: true })
  subtitle?: string | null;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;

  @ApiProperty({ required: false, nullable: true })
  customerName?: string | null;

  @ApiProperty({ required: false, nullable: true })
  serviceName?: string | null;

  @ApiProperty({ required: false, nullable: true })
  amount?: number | null;

  @ApiProperty({ required: false, nullable: true })
  currency?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paymentStatus?: string | null;

  @ApiProperty({ required: false, nullable: true })
  scheduledStartAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  href?: string | null;
}

export class AdminProviderDetailResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminProviderBusinessDto })
  business: AdminProviderBusinessDto;

  @ApiProperty({ type: AdminProviderUserDto })
  user: AdminProviderUserDto;

  @ApiProperty()
  role: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  isBookableProvider: boolean;

  @ApiProperty({ required: false, nullable: true })
  providerDisplayName?: string | null;

  @ApiProperty()
  bookingPriority: number;

  @ApiPropertyOptional({ type: [String] })
  permissions?: string[];

  @ApiProperty({ type: [AdminProviderServiceSummaryDto] })
  services: AdminProviderServiceSummaryDto[];

  @ApiProperty({ type: AdminProviderQuickMetricsDto })
  quickMetrics: AdminProviderQuickMetricsDto;

  @ApiProperty({ type: [AdminProviderRecentActivityItemDto] })
  recentActivity: AdminProviderRecentActivityItemDto[];

  @ApiProperty({ required: false, nullable: true })
  availabilityConfiguredAt?: string | null;

  @ApiProperty()
  approvedTimeOffCount: number;

  @ApiProperty({ required: false, nullable: true })
  upcomingTimeOffStartAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}
