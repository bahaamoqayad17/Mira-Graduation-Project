import type {
  ToolDefinition,
  ToolResult,
} from '../../../ai/tools/interfaces/tool.interface';
import type {
  CentralConversationAIState,
  CentralFlow,
} from '../../schemas/central-conversation.schema';

export type MiraCentralAgentUsage = {
  mode: 'prompt' | 'fallback';
  provider?: string;
  model?: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  durationMs?: number;
  startedAt: Date;
  finishedAt: Date;
};

export type MiraCentralToolCallRecord = {
  name: string;
  arguments?: Record<string, unknown>;
  result?: Record<string, unknown>;
  success?: boolean;
};

export type MiraCentralPlatformContext = {
  marketplace: {
    activeBusinessesCount: number;
    activeProvidersCount: number;
    activeServicesCount: number;
    sampleBusinessTypes: string[];
    sampleCities: string[];
  };
  currentDateTime: string;
};

export type MiraCentralSpecialistInput = {
  message: string;
  aiState?: CentralConversationAIState;
  phoneNumber?: string;
  displayName?: string;
  channel?: 'sms' | 'admin_test';
  source?: 'twilio_central' | 'admin_dashboard';
};

export type MiraCentralAgentContext = {
  request: MiraCentralSpecialistInput;
  baseContext: MiraCentralPlatformContext;
  memory: CentralConversationAIState;
};

export type MiraCentralToolExecutionRecord = {
  name: string;
  arguments: Record<string, unknown>;
  result: ToolResult;
};

export interface MiraCentralTool {
  definition: ToolDefinition;
  execute(
    args: Record<string, unknown>,
    context: MiraCentralAgentContext,
  ): Promise<ToolResult>;
}

export type MiraCentralSpecialistResult = {
  flow: CentralFlow;
  currentAgent: string;
  responseKey: string;
  draft: string;
  confidence: number;
  aiState: CentralConversationAIState;
  toolCalls?: MiraCentralToolCallRecord[];
  usage?: MiraCentralAgentUsage;
};
