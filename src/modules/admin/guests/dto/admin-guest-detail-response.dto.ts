import { ApiProperty } from '@nestjs/swagger';

export class AdminGuestStripeSummaryDto {
  @ApiProperty({ required: false, nullable: true })
  customerId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  defaultPaymentMethodId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  brand?: string | null;

  @ApiProperty({ required: false, nullable: true })
  last4?: string | null;
}

export class AdminGuestBookingInsightsDto {
  @ApiProperty({ required: false, nullable: true })
  lastServiceBooked?: string | null;

  @ApiProperty({ required: false, nullable: true })
  mostFrequentService?: string | null;

  @ApiProperty({ required: false, nullable: true })
  preferredCategory?: string | null;

  @ApiProperty({ required: false, nullable: true })
  serviceConsistencyScore?: number | null;

  @ApiProperty({ required: false, nullable: true })
  categoryConsistencyScore?: number | null;

  @ApiProperty({ required: false, nullable: true })
  lastBookingStatus?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}

export class AdminGuestDemoLimitDto {
  @ApiProperty({ required: false, nullable: true })
  reachedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  notifiedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  reason?: string | null;

  @ApiProperty({ required: false, nullable: true })
  limitValue?: number | null;
}

export class AdminGuestDetailBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;

  @ApiProperty({ required: false, nullable: true })
  miraStatus?: string | null;
}

export class AdminGuestProfileDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  mobile_number: string;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;

  @ApiProperty()
  vip: boolean;

  @ApiProperty({ type: AdminGuestDetailBusinessDto })
  business: AdminGuestDetailBusinessDto;

  @ApiProperty({ type: [String] })
  tags: string[];

  @ApiProperty({ type: [String] })
  preferences: string[];

  @ApiProperty({ required: false, nullable: true })
  tone?: string | null;

  @ApiProperty({ required: false, nullable: true })
  preferredTimeWindow?: string | null;

  @ApiProperty({ required: false, nullable: true })
  preferredService?: string | null;

  @ApiProperty({ required: false, nullable: true })
  preferredStaff?: string | null;

  @ApiProperty({ required: false, nullable: true })
  preferredContactMethod?: string | null;

  @ApiProperty({ required: false, nullable: true })
  communicationStyle?: string | null;

  @ApiProperty({ required: false, nullable: true })
  bookingLeadTime?: string | null;

  @ApiProperty({ required: false, nullable: true })
  budgetPreference?: string | null;

  @ApiProperty({ type: [String] })
  preferredDays: string[];

  @ApiProperty({ type: [String] })
  visitGoals: string[];

  @ApiProperty({ type: [String] })
  avoidNotes: string[];

  @ApiProperty({ type: [String] })
  memoryNotes: string[];

  @ApiProperty({ type: [String] })
  inferredNeeds: string[];

  @ApiProperty({ type: [String] })
  painPoints: string[];

  @ApiProperty({ type: [String] })
  objections: string[];

  @ApiProperty({ type: [String] })
  decisionDrivers: string[];

  @ApiProperty({ required: false, nullable: true })
  engagementLevel?: string | null;

  @ApiProperty({
    type: AdminGuestBookingInsightsDto,
    required: false,
    nullable: true,
  })
  bookingInsights?: AdminGuestBookingInsightsDto | null;

  @ApiProperty({ required: false, nullable: true })
  feedbackCompletedBookingFlows?: number | null;

  @ApiProperty({ required: false, nullable: true })
  feedbackPromptedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  feedbackPromptedBookingFlowCount?: number | null;

  @ApiProperty({ required: false, nullable: true })
  feedbackPromptToken?: string | null;

  @ApiProperty({
    type: AdminGuestDemoLimitDto,
    required: false,
    nullable: true,
  })
  demoLimit?: AdminGuestDemoLimitDto | null;

  @ApiProperty({
    type: AdminGuestStripeSummaryDto,
    required: false,
    nullable: true,
  })
  stripe?: AdminGuestStripeSummaryDto | null;

  @ApiProperty({ required: false, nullable: true })
  squareCustomerId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastSyncedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}

export class AdminGuestSummaryDto {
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
  totalConversations: number;

  @ApiProperty()
  activeConversations: number;

  @ApiProperty()
  paymentCount: number;

  @ApiProperty()
  successfulPaymentCount: number;

  @ApiProperty()
  totalPaidAmount: number;

  @ApiProperty()
  actualRevenueGenerated: number;

  @ApiProperty()
  expectedRevenueGenerated: number;

  @ApiProperty()
  feedbackCount: number;

  @ApiProperty({ required: false, nullable: true })
  lastBookingAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastConversationAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastPaymentAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastFeedbackAt?: string | null;
}

export class AdminGuestLatestBookingDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  source: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  paymentStatus: string;

  @ApiProperty({ required: false, nullable: true })
  startAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  endAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminGuestLatestConversationDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  disable_ai_agent: boolean;

  @ApiProperty({ required: false, nullable: true })
  lastMessageAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastMessagePreview?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminGuestLatestPaymentDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ required: false, nullable: true })
  bookingId?: string | null;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  receiptUrl?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminGuestLatestFeedbackDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  source: string;

  @ApiProperty()
  bookingExperience: string;

  @ApiProperty({ required: false, nullable: true })
  understoodRequest?: string | null;

  @ApiProperty({ required: false, nullable: true })
  wouldUseAgain?: string | null;

  @ApiProperty({ required: false, nullable: true })
  likedMost?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminGuestLatestActivityDto {
  @ApiProperty({
    type: AdminGuestLatestBookingDto,
    required: false,
    nullable: true,
  })
  booking?: AdminGuestLatestBookingDto | null;

  @ApiProperty({
    type: AdminGuestLatestConversationDto,
    required: false,
    nullable: true,
  })
  conversation?: AdminGuestLatestConversationDto | null;

  @ApiProperty({
    type: AdminGuestLatestPaymentDto,
    required: false,
    nullable: true,
  })
  payment?: AdminGuestLatestPaymentDto | null;

  @ApiProperty({
    type: AdminGuestLatestFeedbackDto,
    required: false,
    nullable: true,
  })
  feedback?: AdminGuestLatestFeedbackDto | null;
}

export class AdminGuestDetailResponseDto {
  @ApiProperty({ type: AdminGuestProfileDto })
  profile: AdminGuestProfileDto;

  @ApiProperty({ type: AdminGuestSummaryDto })
  summary: AdminGuestSummaryDto;

  @ApiProperty({ type: AdminGuestLatestActivityDto })
  latestActivity: AdminGuestLatestActivityDto;
}
