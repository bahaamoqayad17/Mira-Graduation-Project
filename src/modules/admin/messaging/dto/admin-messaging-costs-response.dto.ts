import { ApiProperty } from '@nestjs/swagger';

export class AdminMessagingCostTrendItemDto {
  @ApiProperty()
  date: string;

  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty()
  outboundMessages: number;

  @ApiProperty()
  averageCostPerOutboundMessageUsd: number;
}

export class AdminMessagingProviderCostItemDto {
  @ApiProperty()
  provider: string;

  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty()
  outboundMessages: number;

  @ApiProperty()
  averageCostPerOutboundMessageUsd: number;
}

export class AdminMessagingCostsResponseDto {
  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty()
  outboundMessages: number;

  @ApiProperty()
  averageCostPerOutboundMessageUsd: number;

  @ApiProperty({ type: [AdminMessagingCostTrendItemDto] })
  trends: AdminMessagingCostTrendItemDto[];

  @ApiProperty({ type: [AdminMessagingProviderCostItemDto] })
  providers: AdminMessagingProviderCostItemDto[];

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;
}
