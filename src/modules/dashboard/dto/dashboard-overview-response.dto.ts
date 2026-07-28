import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DashboardTopStatsDto {
  @ApiProperty()
  todaysBookingsCount: number;

  @ApiProperty()
  activeConversationsCount: number;

  @ApiProperty()
  pendingConfirmationsCount: number;

  @ApiProperty()
  todaysRevenue: number;

  @ApiPropertyOptional()
  todaysBookingsDeltaVsYesterday?: number;

  @ApiPropertyOptional()
  todaysRevenueDeltaVsLastWeek?: number;
}

export class DashboardActivityCustomerDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class DashboardRecentActivityDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  occurredAt: string;

  @ApiProperty({ type: DashboardActivityCustomerDto })
  customer: DashboardActivityCustomerDto;

  @ApiProperty({
    enum: [
      'booking_confirmed',
      'appointment_in_progress',
      'booking_reschedule_requested',
      'payment_received',
      'booking_inquiry',
      'appointment_completed',
    ],
  })
  type:
    | 'booking_confirmed'
    | 'appointment_in_progress'
    | 'booking_reschedule_requested'
    | 'payment_received'
    | 'booking_inquiry'
    | 'appointment_completed';

  @ApiProperty({ enum: ['success', 'pending', 'failed', 'info'] })
  status: 'success' | 'pending' | 'failed' | 'info';

  @ApiProperty()
  label: string;

  @ApiPropertyOptional({ enum: ['booking', 'conversation', 'payment'] })
  entityType?: 'booking' | 'conversation' | 'payment';

  @ApiPropertyOptional()
  entityId?: string;
}

export class DashboardUpcomingTodayItemDto {
  @ApiProperty()
  bookingId: string;

  @ApiProperty()
  customerName: string;

  @ApiProperty()
  serviceName: string;

  @ApiProperty()
  startAt: string;

  @ApiProperty()
  durationMins: number;

  @ApiPropertyOptional()
  providerName?: string;

  @ApiPropertyOptional()
  status?: string;

  @ApiPropertyOptional()
  amount?: number;
}

export class DashboardWeekSummaryDto {
  @ApiProperty()
  appointmentsThisWeek: number;

  @ApiProperty()
  messagesHandledThisWeek: number;

  @ApiProperty({
    description: 'Value between 0 and 1',
    example: 0.74,
  })
  aiResolutionRateThisWeek: number;

  @ApiProperty()
  revenueThisWeek: number;
}

export class DashboardOverviewResponseDto {
  @ApiProperty({ type: DashboardTopStatsDto })
  stats: DashboardTopStatsDto;

  @ApiProperty({ type: [DashboardRecentActivityDto] })
  recentActivity: DashboardRecentActivityDto[];

  @ApiProperty({ type: [DashboardUpcomingTodayItemDto] })
  upcomingToday: DashboardUpcomingTodayItemDto[];

  @ApiProperty({ type: DashboardWeekSummaryDto })
  weekSummary: DashboardWeekSummaryDto;

  @ApiProperty()
  generatedAt: string;
}
