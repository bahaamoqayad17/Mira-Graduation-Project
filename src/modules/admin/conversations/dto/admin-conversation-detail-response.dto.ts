import { ApiProperty } from '@nestjs/swagger';
import {
  AdminConversationBusinessDto,
  AdminConversationCustomerDto,
} from './admin-conversations-response.dto';

export class AdminConversationRelatedBookingDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  startAt: string;

  @ApiProperty()
  endAt: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  paymentStatus: string;
}

export class AdminConversationSupportTicketSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  severity: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  createdAt: string;
}

export class AdminConversationInternalNoteDto {
  @ApiProperty()
  note: string;

  @ApiProperty({ required: false, nullable: true })
  createdBy?: string | null;

  @ApiProperty()
  createdAt: string;
}

export class AdminConversationAiUsageCallDto {
  @ApiProperty({ required: false, nullable: true })
  agent?: string | null;

  @ApiProperty({ required: false, nullable: true })
  phase?: string | null;

  @ApiProperty({ required: false, nullable: true })
  provider?: string | null;

  @ApiProperty({ required: false, nullable: true })
  model?: string | null;

  @ApiProperty({ required: false, nullable: true })
  startedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  finishedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  durationMs?: number | null;

  @ApiProperty()
  totalTokens: number;

  @ApiProperty()
  estimatedCostUsd: number;

  @ApiProperty({ required: false, nullable: true })
  finishReason?: string | null;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;

  @ApiProperty({ required: false, nullable: true })
  error?: string | null;
}

export class AdminConversationAiUsageMessageDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  direction: string;

  @ApiProperty({ required: false, nullable: true })
  content?: string | null;

  @ApiProperty({ required: false, nullable: true })
  senderKind?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  aiStartedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  aiFinishedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  aiDurationMs?: number | null;

  @ApiProperty({ required: false, nullable: true })
  intent?: string | null;

  @ApiProperty({ required: false, nullable: true })
  responseKind?: string | null;

  @ApiProperty({ required: false, nullable: true })
  pathTier?: string | null;

  @ApiProperty()
  aiCostUsd: number;

  @ApiProperty()
  aiTotalTokens: number;

  @ApiProperty()
  modelCallCount: number;

  @ApiProperty()
  toolCallCount: number;

  @ApiProperty({ type: [AdminConversationAiUsageCallDto] })
  calls: AdminConversationAiUsageCallDto[];
}

export class AdminConversationAiUsageSummaryDto {
  @ApiProperty()
  totalAiCostUsd: number;

  @ApiProperty()
  totalAiTokens: number;

  @ApiProperty()
  modelCallCount: number;

  @ApiProperty()
  toolCallCount: number;

  @ApiProperty()
  failedAiCalls: number;

  @ApiProperty()
  fallbackResponses: number;

  @ApiProperty({ type: [String] })
  toolNames: string[];

  @ApiProperty({ type: [String] })
  models: string[];
}

export class AdminConversationMessageThreadItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  direction: string;

  @ApiProperty({ required: false, nullable: true })
  senderKind?: string | null;

  @ApiProperty({ required: false, nullable: true })
  senderLabel?: string | null;

  @ApiProperty()
  content: string;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  twilioStatus?: string | null;

  @ApiProperty()
  aiCostUsd: number;

  @ApiProperty()
  aiTotalTokens: number;
}

export class AdminConversationDetailResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminConversationBusinessDto })
  business: AdminConversationBusinessDto;

  @ApiProperty({ type: AdminConversationCustomerDto })
  customer: AdminConversationCustomerDto;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  reviewStatus: string;

  @ApiProperty({ required: false, nullable: true })
  reviewedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  reviewedBy?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastMessagePreview?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastMessageAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty()
  disable_ai_agent: boolean;

  @ApiProperty()
  escalated: boolean;

  @ApiProperty({ required: false, nullable: true })
  relatedBooking?: AdminConversationRelatedBookingDto | null;

  @ApiProperty({ type: [AdminConversationSupportTicketSummaryDto] })
  relatedSupportTickets: AdminConversationSupportTicketSummaryDto[];

  @ApiProperty({ type: [AdminConversationInternalNoteDto] })
  internalNotes: AdminConversationInternalNoteDto[];

  @ApiProperty({ type: AdminConversationAiUsageSummaryDto })
  aiUsageSummary: AdminConversationAiUsageSummaryDto;

  @ApiProperty({ type: [AdminConversationAiUsageMessageDto] })
  aiUsageByMessage: AdminConversationAiUsageMessageDto[];

  @ApiProperty({ type: [AdminConversationMessageThreadItemDto] })
  messages: AdminConversationMessageThreadItemDto[];
}
