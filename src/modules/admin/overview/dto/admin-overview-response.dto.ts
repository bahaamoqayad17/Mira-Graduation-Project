import { ApiProperty } from '@nestjs/swagger';

export class AdminOverviewSystemHealthDto {
  @ApiProperty({ enum: ['healthy', 'degraded', 'down', 'unknown'] })
  status: 'healthy' | 'degraded' | 'down' | 'unknown';
}

export class AdminOverviewMetricsDto {
  @ApiProperty()
  totalBusinesses: number;

  @ApiProperty()
  activeBusinesses: number;

  @ApiProperty({ required: false, nullable: true })
  trialBusinesses: number | null;

  @ApiProperty()
  pausedBusinesses: number;

  @ApiProperty()
  churnedBusinesses: number;

  @ApiProperty()
  mrr: number;

  @ApiProperty()
  arr: number;

  @ApiProperty()
  bookingsInRange: number;

  @ApiProperty()
  conversationsInRange: number;

  @ApiProperty()
  messagesInRange: number;

  @ApiProperty()
  aiResolutionRateEstimate: number;

  @ApiProperty()
  aiCostUsdInRange: number;

  @ApiProperty()
  openSupportTickets: number;

  @ApiProperty()
  criticalSupportTickets: number;

  @ApiProperty()
  failedPayments: number;

  @ApiProperty({ type: AdminOverviewSystemHealthDto })
  systemHealth: AdminOverviewSystemHealthDto;
}

export class AdminOverviewTrendPointDto {
  @ApiProperty()
  date: string;

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  bookings: number;

  @ApiProperty()
  conversations: number;

  @ApiProperty()
  messages: number;

  @ApiProperty()
  aiCostUsd: number;
}

export class AdminOverviewRecentBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  miraStatus?: string | null;

  @ApiProperty()
  ownerName: string;

  @ApiProperty()
  createdAt: string;
}

export class AdminOverviewCriticalTicketDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  businessId: string;

  @ApiProperty()
  businessName: string;

  @ApiProperty()
  severity: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  createdAt: string;
}

export class AdminOverviewFailedPaymentDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  businessId: string;

  @ApiProperty()
  businessName: string;

  @ApiProperty({ required: false, nullable: true })
  customerId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  customerName?: string | null;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  createdAt: string;
}

export class AdminOverviewAlertDto {
  @ApiProperty({ enum: ['system', 'billing', 'support', 'operations'] })
  type: 'system' | 'billing' | 'support' | 'operations';

  @ApiProperty({ enum: ['info', 'warning', 'critical'] })
  severity: 'info' | 'warning' | 'critical';

  @ApiProperty()
  title: string;

  @ApiProperty()
  message: string;
}

export class AdminOverviewResponseDto {
  @ApiProperty({ type: AdminOverviewMetricsDto })
  metrics: AdminOverviewMetricsDto;

  @ApiProperty({ type: [AdminOverviewTrendPointDto] })
  trends: AdminOverviewTrendPointDto[];

  @ApiProperty({ type: [AdminOverviewRecentBusinessDto] })
  recentBusinesses: AdminOverviewRecentBusinessDto[];

  @ApiProperty({ type: [AdminOverviewCriticalTicketDto] })
  criticalTickets: AdminOverviewCriticalTicketDto[];

  @ApiProperty({ type: [AdminOverviewFailedPaymentDto] })
  failedPayments: AdminOverviewFailedPaymentDto[];

  @ApiProperty({ type: [AdminOverviewAlertDto] })
  alerts: AdminOverviewAlertDto[];

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;

  @ApiProperty({ description: 'Whether some metrics are estimated rather than exact' })
  hasEstimatedMetrics: boolean;
}
