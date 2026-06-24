import { ApiProperty } from '@nestjs/swagger';

export class AdminMiraSummaryMetricsDto {
  @ApiProperty()
  totalAiMessages: number;

  @ApiProperty()
  totalAiConversations: number;

  @ApiProperty()
  activeAiBusinesses: number;

  @ApiProperty()
  totalTokens: number;

  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty()
  averageCostPerConversationUsd: number;

  @ApiProperty()
  averageTurnsPerConversation: number;

  @ApiProperty()
  modelCallCount: number;

  @ApiProperty()
  toolCallCount: number;

  @ApiProperty()
  failedAiCalls: number;

  @ApiProperty()
  failedAiMessages: number;

  @ApiProperty()
  fallbackResponses: number;
}

export class AdminMiraSummaryResponseDto {
  @ApiProperty({ type: AdminMiraSummaryMetricsDto })
  metrics: AdminMiraSummaryMetricsDto;

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;
}
