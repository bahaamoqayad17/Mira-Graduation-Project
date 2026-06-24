import { ApiProperty } from '@nestjs/swagger';

export class AdminFeedbackAttachmentDto {
  @ApiProperty()
  fileName: string;

  @ApiProperty()
  mimeType: string;

  @ApiProperty()
  sizeBytes: number;

  @ApiProperty()
  url: string;

  @ApiProperty()
  storageKey: string;

  @ApiProperty()
  uploadedByType: string;

  @ApiProperty({ required: false, nullable: true })
  uploadedAt?: string | null;
}

export class AdminFeedbackDetailResponseDto {
  @ApiProperty({ enum: ['customer', 'provider'] })
  type: 'customer' | 'provider';

  @ApiProperty()
  id: string;

  @ApiProperty({ required: false, nullable: true })
  businessId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  businessName?: string | null;

  @ApiProperty({ type: Object })
  payload: Record<string, unknown>;

  @ApiProperty({ type: [AdminFeedbackAttachmentDto] })
  attachments: AdminFeedbackAttachmentDto[];

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}
