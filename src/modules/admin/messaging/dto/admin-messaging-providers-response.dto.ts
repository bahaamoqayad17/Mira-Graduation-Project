import { ApiProperty } from '@nestjs/swagger';

export class AdminMessagingProviderItemDto {
  @ApiProperty()
  provider: string;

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
  deliveryRate: number;

  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty()
  averageCostPerOutboundMessageUsd: number;

  @ApiProperty({ type: [String] })
  channels: string[];

  @ApiProperty({ required: false, nullable: true })
  lastMessageAt?: string | null;
}

export class AdminMessagingProvidersResponseDto {
  @ApiProperty({ type: [AdminMessagingProviderItemDto] })
  data: AdminMessagingProviderItemDto[];

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;
}
