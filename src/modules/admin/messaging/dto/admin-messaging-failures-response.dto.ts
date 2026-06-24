import { ApiProperty } from '@nestjs/swagger';

export class AdminMessagingFailureBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class AdminMessagingFailureCustomerDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;

  @ApiProperty({ required: false, nullable: true })
  mobile_number?: string | null;
}

export class AdminMessagingFailureItemDto {
  @ApiProperty()
  messageId: string;

  @ApiProperty()
  conversationId: string;

  @ApiProperty({ type: AdminMessagingFailureBusinessDto })
  business: AdminMessagingFailureBusinessDto;

  @ApiProperty({ type: AdminMessagingFailureCustomerDto })
  customer: AdminMessagingFailureCustomerDto;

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

  @ApiProperty({ required: false, nullable: true })
  errorCode?: string | null;

  @ApiProperty({ required: false, nullable: true })
  errorMessage?: string | null;

  @ApiProperty()
  contentPreview: string;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminMessagingFailuresResponseDto {
  @ApiProperty({ type: [AdminMessagingFailureItemDto] })
  data: AdminMessagingFailureItemDto[];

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
