import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class AdminMiraCentralPaginationDto {
  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  totalPages: number;

  @ApiProperty()
  hasNextPage: boolean;

  @ApiProperty()
  hasPreviousPage: boolean;
}

class AdminMiraCentralTraceDto {
  @ApiProperty({ enum: ['mira_central'] })
  runtime: 'mira_central';

  @ApiProperty({ enum: ['central'] })
  scope: 'central';

  @ApiProperty({ enum: ['gateway'] })
  step: 'gateway';

  @ApiProperty()
  agent: string;
}

export class AdminMiraCentralTestMessageResponseDto {
  @ApiProperty()
  sessionId: string;

  @ApiProperty({ enum: ['sms', 'admin_test'] })
  channel: 'sms' | 'admin_test';

  @ApiProperty()
  flow: string;

  @ApiProperty()
  responseKey: string;

  @ApiProperty()
  message: string;

  @ApiProperty({ type: AdminMiraCentralTraceDto })
  trace: AdminMiraCentralTraceDto;
}

export class AdminMiraCentralConversationListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ required: false, nullable: true })
  phoneNumber?: string | null;

  @ApiProperty({ required: false, nullable: true })
  displayName?: string | null;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  flow: string;

  @ApiProperty({ required: false, nullable: true })
  currentAgent?: string | null;

  @ApiProperty()
  source: string;

  @ApiProperty()
  messageCount: number;

  @ApiProperty({ required: false, nullable: true })
  lastMessageAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastMessagePreview?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}

export class AdminMiraCentralConversationsResponseDto {
  @ApiProperty({ type: [AdminMiraCentralConversationListItemDto] })
  data: AdminMiraCentralConversationListItemDto[];

  @ApiProperty({ type: AdminMiraCentralPaginationDto })
  pagination: AdminMiraCentralPaginationDto;
}

export class AdminMiraCentralMessageItemDto {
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
  responseKey?: string | null;

  @ApiProperty({ required: false, nullable: true, type: Object })
  meta?: Record<string, unknown> | null;

  @ApiProperty({ required: false, nullable: true, type: Object })
  aiUsage?: Record<string, unknown> | null;

  @ApiProperty({ required: false, nullable: true, type: [Object] })
  toolCalls?: Record<string, unknown>[] | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

class AdminMiraCentralConversationDebugSummaryDto {
  @ApiProperty()
  totalMessages: number;

  @ApiProperty()
  inboundMessages: number;

  @ApiProperty()
  outboundMessages: number;

  @ApiProperty()
  aiResponses: number;

  @ApiProperty()
  modelCallCount: number;

  @ApiProperty()
  toolCallCount: number;

  @ApiProperty()
  promptTokens: number;

  @ApiProperty()
  completionTokens: number;

  @ApiProperty()
  totalTokens: number;

  @ApiProperty()
  estimatedCostUsd: number;

  @ApiProperty()
  totalDurationMs: number;

  @ApiProperty()
  averageDurationMs: number;

  @ApiProperty({ type: [String] })
  modelsUsed: string[];

  @ApiProperty({ type: [String] })
  agentsUsed: string[];

  @ApiPropertyOptional({ nullable: true })
  lastAiStatus?: string | null;

  @ApiPropertyOptional({ nullable: true })
  lastAiFinishedAt?: string | null;
}

export class AdminMiraCentralConversationDetailResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ required: false, nullable: true })
  phoneNumber?: string | null;

  @ApiProperty({ required: false, nullable: true })
  displayName?: string | null;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  flow: string;

  @ApiProperty({ required: false, nullable: true })
  currentAgent?: string | null;

  @ApiProperty()
  source: string;

  @ApiProperty({ required: false, nullable: true, type: Object })
  aiState?: Record<string, unknown> | null;

  @ApiProperty({ required: false, nullable: true })
  selectedBusinessId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  selectedProviderId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  handoffTarget?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastMessageAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastMessagePreview?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;

  @ApiProperty({ type: AdminMiraCentralConversationDebugSummaryDto })
  debugSummary: AdminMiraCentralConversationDebugSummaryDto;

  @ApiProperty({ type: [AdminMiraCentralMessageItemDto] })
  messages: AdminMiraCentralMessageItemDto[];
}
