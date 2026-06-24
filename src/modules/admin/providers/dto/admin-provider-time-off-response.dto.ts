import { ApiProperty } from '@nestjs/swagger';

export class AdminProviderApprovedByDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;
}

export class AdminProviderTimeOffItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  type: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  startAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  endAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  notes?: string | null;

  @ApiProperty({ type: AdminProviderApprovedByDto })
  approvedBy: AdminProviderApprovedByDto;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminProviderTimeOffListResponseDto {
  @ApiProperty({ type: [AdminProviderTimeOffItemDto] })
  data: AdminProviderTimeOffItemDto[];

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
