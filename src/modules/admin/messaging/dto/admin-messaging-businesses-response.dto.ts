import { ApiProperty } from '@nestjs/swagger';

export class AdminMessagingBusinessItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false, nullable: true })
  messagingServiceSid?: string | null;

  @ApiProperty({ required: false, nullable: true })
  phoneNumber?: string | null;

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
  uniqueConversations: number;

  @ApiProperty()
  totalCostUsd: number;

  @ApiProperty({ required: false, nullable: true })
  lastMessageAt?: string | null;
}

export class AdminMessagingBusinessesResponseDto {
  @ApiProperty({ type: [AdminMessagingBusinessItemDto] })
  data: AdminMessagingBusinessItemDto[];

  @ApiProperty()
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
