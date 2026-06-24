import { ApiProperty } from '@nestjs/swagger';

export class AdminBusinessOwnerDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;
}

export class AdminBusinessSubscriptionDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;

  @ApiProperty({ required: false, nullable: true })
  currentPeriodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  currentPeriodEnd?: string | null;

  @ApiProperty()
  mrr: number;

  @ApiProperty()
  billableProvidersCount: number;

  @ApiProperty()
  providerSeatAmountUsd: number;
}

export class AdminBusinessListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  mobile_number: string;

  @ApiProperty()
  business_type: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  miraStatus?: string | null;

  @ApiProperty()
  calendar_provider: string;

  @ApiProperty()
  isDemo: boolean;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ type: AdminBusinessOwnerDto })
  owner: AdminBusinessOwnerDto;

  @ApiProperty({ type: AdminBusinessSubscriptionDto })
  subscription: AdminBusinessSubscriptionDto;

  @ApiProperty()
  bookingsThisMonth: number;

  @ApiProperty()
  conversationsThisMonth: number;

  @ApiProperty()
  messagesThisMonth: number;

  @ApiProperty()
  aiResolutionRateEstimate: number;

  @ApiProperty()
  openSupportTickets: number;

  @ApiProperty({ required: false, nullable: true })
  lastActivityAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminBusinessesListResponseDto {
  @ApiProperty({ type: [AdminBusinessListItemDto] })
  data: AdminBusinessListItemDto[];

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
