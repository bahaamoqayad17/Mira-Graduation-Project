import { ApiProperty } from '@nestjs/swagger';

export class AdminProviderBookingCustomerDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  mobile_number: string;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;
}

export class AdminProviderBookingServiceDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  durationMins: number;
}

export class AdminProviderBookingListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminProviderBookingCustomerDto })
  customer: AdminProviderBookingCustomerDto;

  @ApiProperty({ type: AdminProviderBookingServiceDto })
  service: AdminProviderBookingServiceDto;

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

  @ApiProperty({ required: false, nullable: true })
  startAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  endAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminProviderBookingsListResponseDto {
  @ApiProperty({ type: [AdminProviderBookingListItemDto] })
  data: AdminProviderBookingListItemDto[];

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
