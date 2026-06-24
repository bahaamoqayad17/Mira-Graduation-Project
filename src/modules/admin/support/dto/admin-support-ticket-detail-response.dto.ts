import { ApiProperty } from '@nestjs/swagger';
import {
  AdminSupportTicketBusinessDto,
  AdminSupportTicketCustomerDto,
} from './admin-support-tickets-response.dto';

export class AdminSupportAttachmentDto {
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

export class AdminSupportMessageDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  senderType: string;

  @ApiProperty({ required: false, nullable: true })
  senderUserId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  senderCustomerId?: string | null;

  @ApiProperty()
  message: string;

  @ApiProperty()
  isInternal: boolean;

  @ApiProperty({ type: [AdminSupportAttachmentDto] })
  attachments: AdminSupportAttachmentDto[];

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminSupportInternalNoteDto {
  @ApiProperty()
  note: string;

  @ApiProperty({ required: false, nullable: true })
  createdBy?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminSupportTicketDetailResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminSupportTicketBusinessDto })
  business: AdminSupportTicketBusinessDto;

  @ApiProperty({ type: AdminSupportTicketCustomerDto })
  customer: AdminSupportTicketCustomerDto;

  @ApiProperty({ required: false, nullable: true })
  conversationId?: string | null;

  @ApiProperty()
  title: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  issueType: string;

  @ApiProperty()
  severity: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  reportedByType: string;

  @ApiProperty({ type: [String] })
  tags: string[];

  @ApiProperty({ required: false, nullable: true })
  sourcePage?: string | null;

  @ApiProperty({ type: Object })
  context: Record<string, unknown>;

  @ApiProperty({ type: [AdminSupportInternalNoteDto] })
  internalNotes: AdminSupportInternalNoteDto[];

  @ApiProperty({ type: [AdminSupportAttachmentDto] })
  attachments: AdminSupportAttachmentDto[];

  @ApiProperty({ type: [AdminSupportMessageDto] })
  messages: AdminSupportMessageDto[];

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}
