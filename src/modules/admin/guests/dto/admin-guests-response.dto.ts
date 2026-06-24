import { ApiProperty } from '@nestjs/swagger';

export class AdminGuestBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;
}

export class AdminGuestListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  mobile_number: string;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;

  @ApiProperty()
  vip: boolean;

  @ApiProperty({ type: AdminGuestBusinessDto })
  business: AdminGuestBusinessDto;

  @ApiProperty()
  totalBookings: number;

  @ApiProperty()
  completedBookings: number;

  @ApiProperty()
  totalConversations: number;

  @ApiProperty()
  actualRevenueGenerated: number;

  @ApiProperty()
  expectedRevenueGenerated: number;

  @ApiProperty({ required: false, nullable: true })
  lastBookingAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastConversationAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminGuestsPaginationDto {
  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  totalPages: number;

  @ApiProperty()
  hasNextPage: boolean;

  @ApiProperty()
  hasPreviousPage: boolean;
}

export class AdminGuestsListResponseDto {
  @ApiProperty({ type: [AdminGuestListItemDto] })
  data: AdminGuestListItemDto[];

  @ApiProperty({ type: AdminGuestsPaginationDto })
  pagination: AdminGuestsPaginationDto;
}
