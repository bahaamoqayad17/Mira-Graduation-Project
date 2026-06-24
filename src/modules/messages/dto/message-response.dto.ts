import { ApiProperty } from '@nestjs/swagger';

export class MessageResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string;

  @ApiProperty()
  conversation: string;

  @ApiProperty()
  direction: string;

  @ApiProperty({ required: false })
  sender?: {
    kind?: string;
    ref?: string;
    label?: string;
  };

  @ApiProperty()
  content: string;

  @ApiProperty({ required: false })
  meta?: {
    responseKey?: string;
    intent?: string;
    responseKind?: string;
    pathTier?: string;
    humanizationMode?: string;
  };

  @ApiProperty({ required: false })
  aiUsage?: {
    status?: string;
    triggeredByMessage?: string;
    startedAt?: Date;
    finishedAt?: Date;
    durationMs?: number;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    estimatedCostUsd?: number;
    modelCallCount?: number;
    toolCallCount?: number;
    toolNames?: string[];
    calls?: Array<{
      agent?: string;
      phase?: string;
      provider?: string;
      model?: string;
      startedAt?: Date;
      finishedAt?: Date;
      promptTokens?: number;
      completionTokens?: number;
      totalTokens?: number;
      estimatedCostUsd?: number;
      durationMs?: number;
      finishReason?: string;
      status?: string;
      error?: string;
    }>;
    tools?: Array<{
      name?: string;
      success?: boolean;
    }>;
    pricing?: {
      currency?: string;
      source?: string;
      calculatedAt?: Date;
    };
  };

  @ApiProperty({ required: false })
  twilio?: {
    messageSid?: string;
    status?: string;
    cost?: number;
  };

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
