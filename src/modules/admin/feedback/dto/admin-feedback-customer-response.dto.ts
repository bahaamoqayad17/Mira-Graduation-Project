import { ApiProperty } from '@nestjs/swagger';

export class AdminFeedbackCustomerItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ required: false, nullable: true })
  businessId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  businessName?: string | null;

  @ApiProperty({ required: false, nullable: true })
  customerId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  customerName?: string | null;

  @ApiProperty()
  source: string;

  @ApiProperty()
  bookingExperience: string;

  @ApiProperty({ required: false, nullable: true })
  understoodRequest?: string | null;

  @ApiProperty({ required: false, nullable: true })
  wouldUseAgain?: string | null;

  @ApiProperty({ required: false, nullable: true })
  likedMost?: string | null;

  @ApiProperty()
  attachmentCount: number;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminFeedbackCustomerResponseDto {
  @ApiProperty({ type: [AdminFeedbackCustomerItemDto] })
  data: AdminFeedbackCustomerItemDto[];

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
