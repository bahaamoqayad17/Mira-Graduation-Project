import { ApiProperty } from '@nestjs/swagger';

export class AdminConversationBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class AdminConversationCustomerDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  mobile_number: string;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;
}

export class AdminConversationListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminConversationBusinessDto })
  business: AdminConversationBusinessDto;

  @ApiProperty({ type: AdminConversationCustomerDto })
  customer: AdminConversationCustomerDto;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  reviewStatus: string;

  @ApiProperty({ required: false, nullable: true })
  intentEstimate?: string | null;

  @ApiProperty()
  aiResolvedEstimate: boolean;

  @ApiProperty()
  escalated: boolean;

  @ApiProperty()
  bookingCreated: boolean;

  @ApiProperty({ required: false, nullable: true })
  lastMessagePreview?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastActivityAt?: string | null;

  @ApiProperty()
  aiCostUsd: number;

  @ApiProperty()
  aiTotalTokens: number;

  @ApiProperty()
  messageCount: number;
}

export class AdminConversationsListResponseDto {
  @ApiProperty({ type: [AdminConversationListItemDto] })
  data: AdminConversationListItemDto[];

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
