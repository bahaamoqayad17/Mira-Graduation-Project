import { ApiProperty } from '@nestjs/swagger';

export class AdminProviderBusinessDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class AdminProviderUserDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;

  @ApiProperty({ required: false, nullable: true })
  mobile_number?: string | null;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;
}

export class AdminProviderListServiceDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class AdminProviderListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: AdminProviderBusinessDto })
  business: AdminProviderBusinessDto;

  @ApiProperty({ type: AdminProviderUserDto })
  user: AdminProviderUserDto;

  @ApiProperty()
  role: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  isBookableProvider: boolean;

  @ApiProperty({ required: false, nullable: true })
  providerDisplayName?: string | null;

  @ApiProperty()
  bookingPriority: number;

  @ApiProperty()
  serviceCount: number;

  @ApiProperty({ type: [AdminProviderListServiceDto] })
  services: AdminProviderListServiceDto[];

  @ApiProperty()
  totalBookings: number;

  @ApiProperty()
  bookings: number;

  @ApiProperty()
  completedBookings: number;

  @ApiProperty({ required: false, nullable: true })
  lastBookingAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminProvidersListResponseDto {
  @ApiProperty({ type: [AdminProviderListItemDto] })
  data: AdminProviderListItemDto[];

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
