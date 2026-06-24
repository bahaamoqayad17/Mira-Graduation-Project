import { ApiProperty } from '@nestjs/swagger';

export class AdminFeedbackProviderItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ required: false, nullable: true })
  businessId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  businessName?: string | null;

  @ApiProperty({ required: false, nullable: true })
  providerUserId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  providerMemberId?: string | null;

  @ApiProperty()
  source: string;

  @ApiProperty()
  likelihoodOfUse: string;

  @ApiProperty({ required: false, nullable: true })
  savesTime?: string | null;

  @ApiProperty({ required: false, nullable: true })
  bookingAccuracy?: string | null;

  @ApiProperty({ required: false, nullable: true })
  wouldPay?: string | null;

  @ApiProperty({ required: false, nullable: true })
  likedMost?: string | null;

  @ApiProperty()
  attachmentCount: number;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminFeedbackProviderResponseDto {
  @ApiProperty({ type: [AdminFeedbackProviderItemDto] })
  data: AdminFeedbackProviderItemDto[];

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
