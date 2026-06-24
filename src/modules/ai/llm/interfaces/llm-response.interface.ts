import { LLMToolCall } from './llm-message.interface';

export interface LLMUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  model: string;
  provider?: string;
  durationMs?: number;
}

export interface LLMResponse {
  content: string;
  toolCalls?: LLMToolCall[];
  usage: LLMUsage;
  finishReason?: 'stop' | 'length' | 'tool_calls' | 'content_filter';
}
