import { Types } from 'mongoose';
import type { MiraModelUsageCall } from '../agents/mira/types/mira-agent.types';

export interface ChatRequest {
  message: string;
  businessId: Types.ObjectId;
  customerId?: Types.ObjectId;
  conversationId?: Types.ObjectId;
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
}
