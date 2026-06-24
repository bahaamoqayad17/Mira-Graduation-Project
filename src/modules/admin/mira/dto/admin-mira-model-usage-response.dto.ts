import { ApiProperty } from '@nestjs/swagger';

export class AdminMiraModelUsageItemDto {
  @ApiProperty({ required: false, nullable: true })
  model?: string | null;

  @ApiProperty({ required: false, nullable: true })
  provider?: string | null;

  @ApiProperty()
  callCount: number;

  @ApiProperty()
  failedCalls: number;

  @ApiProperty()
  promptTokens: number;

  @ApiProperty()
  completionTokens: number;

  @ApiProperty()
  totalTokens: number;

  @ApiProperty()
  estimatedCostUsd: number;

  @ApiProperty()
  averageDurationMs: number;
}

export class AdminMiraModelUsageResponseDto {
  @ApiProperty({ type: [AdminMiraModelUsageItemDto] })
  data: AdminMiraModelUsageItemDto[];
}
