import { ApiProperty } from '@nestjs/swagger';

export class AdminMiraConversationBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class AdminMiraConversationCustomerDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;

  @ApiProperty({ required: false, nullable: true })
  mobile_number?: string | null;
}

export class AdminMiraExpensiveConversationItemDto {
  @ApiProperty()
  conversationId: string;

  @ApiProperty({ type: AdminMiraConversationBusinessDto })
  business: AdminMiraConversationBusinessDto;

  @ApiProperty({ type: AdminMiraConversationCustomerDto })
  customer: AdminMiraConversationCustomerDto;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  aiMessages: number;

  @ApiProperty()
  totalTurns: number;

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

  @ApiProperty({ required: false, nullable: true })
  lastActivityAt?: string | null;
}

export class AdminMiraExpensiveConversationsResponseDto {
  @ApiProperty({ type: [AdminMiraExpensiveConversationItemDto] })
  data: AdminMiraExpensiveConversationItemDto[];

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
