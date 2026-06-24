import { ApiProperty } from '@nestjs/swagger';
import {
  AdminMiraConversationBusinessDto,
  AdminMiraConversationCustomerDto,
} from './admin-mira-expensive-conversations-response.dto';

export class AdminMiraFailureItemDto {
  @ApiProperty()
  messageId: string;

  @ApiProperty()
  conversationId: string;

  @ApiProperty({ type: AdminMiraConversationBusinessDto })
  business: AdminMiraConversationBusinessDto;

  @ApiProperty({ type: AdminMiraConversationCustomerDto })
  customer: AdminMiraConversationCustomerDto;

  @ApiProperty()
  aiStatus: string;

  @ApiProperty({ required: false, nullable: true })
  agent?: string | null;

  @ApiProperty({ required: false, nullable: true })
  phase?: string | null;

  @ApiProperty({ required: false, nullable: true })
  provider?: string | null;

  @ApiProperty({ required: false, nullable: true })
  model?: string | null;

  @ApiProperty({ required: false, nullable: true })
  finishReason?: string | null;

  @ApiProperty({ required: false, nullable: true })
  error?: string | null;

  @ApiProperty()
  fallbackUsed: boolean;

  @ApiProperty()
  estimatedCostUsd: number;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminMiraFailuresResponseDto {
  @ApiProperty({ type: [AdminMiraFailureItemDto] })
  data: AdminMiraFailureItemDto[];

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
