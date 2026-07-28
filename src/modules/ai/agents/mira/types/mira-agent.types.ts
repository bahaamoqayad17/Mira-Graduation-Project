import { Types } from 'mongoose';
import type { LLMMessage } from '../../../llm/llm.service';
import type { MiraContext } from '../../../context/context.service';
import type {
  ToolDefinition,
  ToolResult,
} from '../../../tools/interfaces/tool.interface';

export type BookingProviderKind = 'native' | 'square';

export interface MiraProviderDescriptor {
  kind: BookingProviderKind;
  label: string;
  supportsRealtimeAvailability: boolean;
  supportsExternalSync: boolean;
  supportsPayments: boolean;
  notes: string[];
  metadata?: Record<string, unknown>;
}

export interface MiraAgentMemoryState {
  schemaVersion: 'agent_runtime.v1';
  introduced?: boolean;
  conversationMode?: string;
  lastIntent?: string;
  lastResponseKey?: string;
  lastToolNames?: string[];
  lastServiceDiscussed?: string;
  lastServiceIdsDiscussed?: string[];
  lastCategoryDiscussed?: string;
  lastSelectedBookingId?: string;
  lastSelectedBookingStartAt?: string;
  lastSelectedBookingLabel?: string;
  providerKind?: BookingProviderKind;
  pendingAction?: string | null;
  updatedAt?: string;
}

export interface MiraAgentContext {
  request: {
    message: string;
    businessId: Types.ObjectId;
    customerId?: Types.ObjectId;
    conversationId?: Types.ObjectId;
  };
  baseContext: MiraContext;
  aiSettings: MiraContext['aiSettings'];
  provider: MiraProviderDescriptor;
  memory: MiraAgentMemoryState;
}

export interface MiraToolExecutionRecord {
  name: string;
  arguments: Record<string, unknown>;
  result: ToolResult;
}

export interface MiraModelUsageCall {
  agent: string;
  phase?: string;
  provider?: string;
  model?: string;
  startedAt?: Date;
  finishedAt?: Date;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd?: number;
  durationMs?: number;
  finishReason?: string;
  status?: 'success' | 'failed' | 'skipped';
  error?: string;
}

export interface MiraManagerRunResult {
  response: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  usageCalls?: MiraModelUsageCall[];
  toolExecutions: MiraToolExecutionRecord[];
  memory: MiraAgentMemoryState;
  finalizedInRuntime?: boolean;
}

export type MiraSpecialistRoute =
  | 'new_booking'
  | 'existing_booking'
  | 'business_info'
  | 'waitlist_payment'
  | 'general_assistance';

export interface MiraRouteDecision {
  route: MiraSpecialistRoute;
  reason: string;
}

export interface MiraManagerTool {
  definition: ToolDefinition;
  execute(
    args: Record<string, unknown>,
    context: MiraAgentContext,
  ): Promise<ToolResult>;
}

export interface MiraVoiceRewriteInput {
  draftReply: string;
  userMessage: string;
  businessId?: Types.ObjectId;
  context: MiraContext;
  priorMessages?: LLMMessage[];
  toolExecutions?: MiraToolExecutionRecord[];
}
