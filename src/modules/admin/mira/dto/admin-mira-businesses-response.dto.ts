import { ApiProperty } from '@nestjs/swagger';

export class AdminMiraBusinessUsageItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false, nullable: true })
  miraStatus?: string | null;

  @ApiProperty()
  aiMessages: number;

  @ApiProperty()
  aiConversations: number;

  @ApiProperty()
  totalTokens: number;

  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty()
  modelCallCount: number;

  @ApiProperty()
  toolCallCount: number;

  @ApiProperty()
  failedAiCalls: number;

  @ApiProperty()
  fallbackResponses: number;
}

export class AdminMiraBusinessesResponseDto {
  @ApiProperty({ type: [AdminMiraBusinessUsageItemDto] })
  data: AdminMiraBusinessUsageItemDto[];
}
