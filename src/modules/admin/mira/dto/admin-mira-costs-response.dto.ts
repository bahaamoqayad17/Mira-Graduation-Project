import { ApiProperty } from '@nestjs/swagger';

export class AdminMiraCostTrendItemDto {
  @ApiProperty()
  date: string;

  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty()
  averageCostPerAiMessageUsd: number;

  @ApiProperty()
  averageCostPerModelCallUsd: number;
}

export class AdminMiraCostTopBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  totalCostUsd: number;
}

export class AdminMiraCostsResponseDto {
  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty()
  averageCostPerAiMessageUsd: number;

  @ApiProperty()
  averageCostPerConversationUsd: number;

  @ApiProperty()
  averageCostPerModelCallUsd: number;

  @ApiProperty({ type: [AdminMiraCostTrendItemDto] })
  trends: AdminMiraCostTrendItemDto[];

  @ApiProperty({ type: [AdminMiraCostTopBusinessDto] })
  topBusinesses: AdminMiraCostTopBusinessDto[];

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;
}
