import { Types } from 'mongoose';
import type { MiraModelUsageCall } from '../agents/mira/types/mira-agent.types';

export interface ChatRequest {
  message: string;
  businessId: Types.ObjectId;
  customerId?: Types.ObjectId;
  conversationId?: Types.ObjectId;
}

export interface ResponseMeta {
  responseKey: string;
  intent?: string;
  responseKind?: string;
  pathTier?: string;
  humanizationMode?: string;
  feedbackPrompt?: {
    source: string;
    token: string;
    completedBookingFlows: number;
    message?: string;
  };
}

export interface ChatResponse {
  response: string;
  toolCalls?: Array<{
    name: string;
    arguments: unknown;
    result: unknown;
  }>;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  usageCalls?: MiraModelUsageCall[];
  conversationId?: Types.ObjectId;
  responseMeta?: ResponseMeta;
}
