import { ApiProperty } from '@nestjs/swagger';

export class AdminSupportTicketBusinessDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;
}

export class AdminSupportTicketCustomerDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;
}

export class AdminSupportTicketListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminSupportTicketBusinessDto })
  business: AdminSupportTicketBusinessDto;

  @ApiProperty({ type: AdminSupportTicketCustomerDto })
  customer: AdminSupportTicketCustomerDto;

  @ApiProperty()
  title: string;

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

  @ApiProperty()
  attachmentCount: number;

  @ApiProperty()
  messageCount: number;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminSupportTicketsResponseDto {
  @ApiProperty({ type: [AdminSupportTicketListItemDto] })
  data: AdminSupportTicketListItemDto[];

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
