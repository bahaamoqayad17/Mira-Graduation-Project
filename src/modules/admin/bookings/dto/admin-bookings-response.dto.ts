import { ApiProperty } from '@nestjs/swagger';

export class AdminBookingBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class AdminBookingCustomerDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  mobile_number: string;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;
}

export class AdminBookingProviderDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;
}

export class AdminBookingServiceDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  durationMins: number;
}

export class AdminBookingListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminBookingBusinessDto })
  business: AdminBookingBusinessDto;

  @ApiProperty({ type: AdminBookingCustomerDto })
  customer: AdminBookingCustomerDto;

  @ApiProperty({ type: AdminBookingProviderDto })
  provider: AdminBookingProviderDto;

  @ApiProperty({ type: AdminBookingServiceDto })
  service: AdminBookingServiceDto;

  @ApiProperty()
  status: string;

  @ApiProperty()
  source: string;

  @ApiProperty()
  paymentStatus: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  startAt: string;

  @ApiProperty()
  endAt: string;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty()
  hasPaymentRecord: boolean;

  @ApiProperty({ required: false, nullable: true })
  relatedConversationId?: string | null;

  @ApiProperty()
  hasConversationContext: boolean;
}

export class AdminBookingsListResponseDto {
  @ApiProperty({ type: [AdminBookingListItemDto] })
  data: AdminBookingListItemDto[];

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
