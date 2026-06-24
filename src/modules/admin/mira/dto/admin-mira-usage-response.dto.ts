import { ApiProperty } from '@nestjs/swagger';

export class AdminMiraUsageTrendItemDto {
  @ApiProperty()
  date: string;

  @ApiProperty()
  aiMessages: number;

  @ApiProperty()
  aiConversations: number;

  @ApiProperty()
  totalTokens: number;

  @ApiProperty()
  modelCallCount: number;

  @ApiProperty()
  toolCallCount: number;

  @ApiProperty()
  failedAiMessages: number;

  @ApiProperty()
  fallbackResponses: number;
}

export class AdminMiraUsageResponseDto {
  @ApiProperty({ type: [AdminMiraUsageTrendItemDto] })
  trends: AdminMiraUsageTrendItemDto[];

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;
}
