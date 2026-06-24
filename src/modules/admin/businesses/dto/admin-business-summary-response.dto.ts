import { ApiProperty } from '@nestjs/swagger';

export class AdminBusinessSummaryResponseDto {
  @ApiProperty()
  totalCustomers: number;

  @ApiProperty()
  totalMembers: number;

  @ApiProperty()
  totalProviders: number;

  @ApiProperty()
  totalBookings: number;

  @ApiProperty()
  confirmedBookings: number;

  @ApiProperty()
  completedBookings: number;

  @ApiProperty()
  cancelledBookings: number;

  @ApiProperty()
  totalConversations: number;

  @ApiProperty()
  activeConversations: number;

  @ApiProperty()
  resolvedConversations: number;

  @ApiProperty()
  totalMessages: number;

  @ApiProperty()
  totalPayments: number;

  @ApiProperty()
  succeededPayments: number;

  @ApiProperty()
  failedPayments: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  openSupportTickets: number;

  @ApiProperty()
  criticalSupportTickets: number;

  @ApiProperty({ required: false, nullable: true })
  lastActivityAt?: string | null;
}
