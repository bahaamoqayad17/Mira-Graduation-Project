import { ApiProperty } from '@nestjs/swagger';

export class AdminMessagingBreakdownItemDto {
  @ApiProperty()
  key: string;

  @ApiProperty()
  label: string;

  @ApiProperty()
  totalMessages: number;

  @ApiProperty()
  inboundMessages: number;

  @ApiProperty()
  outboundMessages: number;
}

export class AdminMessagingSummaryMetricsDto {
  @ApiProperty()
  totalMessages: number;

  @ApiProperty()
  inboundMessages: number;

  @ApiProperty()
  outboundMessages: number;

  @ApiProperty()
  deliveredOutboundMessages: number;

  @ApiProperty()
  failedOutboundMessages: number;

  @ApiProperty()
  pendingOutboundMessages: number;

  @ApiProperty()
  activeBusinesses: number;

  @ApiProperty()
  activeConversations: number;

  @ApiProperty()
  deliveryRate: number;

  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty()
  averageCostPerOutboundMessageUsd: number;

  @ApiProperty({ required: false, nullable: true })
  lastMessageAt?: string | null;
}

export class AdminMessagingSummaryResponseDto {
  @ApiProperty({ type: AdminMessagingSummaryMetricsDto })
  metrics: AdminMessagingSummaryMetricsDto;

  @ApiProperty({ type: [AdminMessagingBreakdownItemDto] })
  messagesByChannel: AdminMessagingBreakdownItemDto[];

  @ApiProperty({ type: [AdminMessagingBreakdownItemDto] })
  messagesByProvider: AdminMessagingBreakdownItemDto[];

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;
}
