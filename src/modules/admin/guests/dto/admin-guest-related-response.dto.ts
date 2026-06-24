import { ApiProperty } from '@nestjs/swagger';

export class AdminGuestTimelineItemDto {
  @ApiProperty()
  type: 'booking' | 'conversation' | 'payment' | 'feedback';

  @ApiProperty()
  id: string;

  @ApiProperty()
  occurredAt: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ required: false, nullable: true })
  subtitle?: string | null;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;

  @ApiProperty({ required: false, nullable: true })
  href?: string | null;
}

export class AdminGuestTimelineResponseDto {
  @ApiProperty({ type: [AdminGuestTimelineItemDto] })
  data: AdminGuestTimelineItemDto[];

  @ApiProperty()
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export class AdminGuestConversationItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  intentEstimate?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastMessagePreview?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastActivityAt?: string | null;

  @ApiProperty()
  aiCostUsd: number;

  @ApiProperty()
  aiTotalTokens: number;

  @ApiProperty()
  messageCount: number;
}

export class AdminGuestConversationsResponseDto {
  @ApiProperty({ type: [AdminGuestConversationItemDto] })
  data: AdminGuestConversationItemDto[];

  @ApiProperty()
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export class AdminGuestBookingProviderDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;
}

export class AdminGuestBookingServiceDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class AdminGuestBookingItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminGuestBookingProviderDto })
  provider: AdminGuestBookingProviderDto;

  @ApiProperty({ type: AdminGuestBookingServiceDto })
  service: AdminGuestBookingServiceDto;

  @ApiProperty()
  status: string;

  @ApiProperty()
  source: string;

  @ApiProperty()
  paymentStatus: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty({ required: false, nullable: true })
  startAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  endAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  relatedConversationId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminGuestBookingsResponseDto {
  @ApiProperty({ type: [AdminGuestBookingItemDto] })
  data: AdminGuestBookingItemDto[];

  @ApiProperty()
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export class AdminGuestPaymentItemDto {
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
  refundReason?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminGuestPaymentsResponseDto {
  @ApiProperty({ type: [AdminGuestPaymentItemDto] })
  data: AdminGuestPaymentItemDto[];

  @ApiProperty()
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export class AdminGuestFeedbackItemDto {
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

  @ApiProperty()
  attachmentCount: number;

  @ApiProperty({ required: false, nullable: true })
  conversationId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminGuestFeedbackResponseDto {
  @ApiProperty({ type: [AdminGuestFeedbackItemDto] })
  data: AdminGuestFeedbackItemDto[];

  @ApiProperty()
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
