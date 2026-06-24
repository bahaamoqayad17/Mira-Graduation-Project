import { ApiProperty } from '@nestjs/swagger';

export class AdminMessagingMessageBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class AdminMessagingMessageCustomerDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;

  @ApiProperty({ required: false, nullable: true })
  mobile_number?: string | null;
}

export class AdminMessagingMessageSenderDto {
  @ApiProperty({ required: false, nullable: true })
  kind?: string | null;

  @ApiProperty({ required: false, nullable: true })
  label?: string | null;
}

export class AdminMessagingMessageItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  conversationId: string;

  @ApiProperty({ type: AdminMessagingMessageBusinessDto })
  business: AdminMessagingMessageBusinessDto;

  @ApiProperty({ type: AdminMessagingMessageCustomerDto })
  customer: AdminMessagingMessageCustomerDto;

  @ApiProperty({ type: AdminMessagingMessageSenderDto })
  sender: AdminMessagingMessageSenderDto;

  @ApiProperty()
  direction: string;

  @ApiProperty()
  provider: string;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  providerStatus?: string | null;

  @ApiProperty({ required: false, nullable: true })
  providerMessageId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  costUsd?: number | null;

  @ApiProperty()
  content: string;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminMessagingMessagesResponseDto {
  @ApiProperty({ type: [AdminMessagingMessageItemDto] })
  data: AdminMessagingMessageItemDto[];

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
