import { ApiProperty } from '@nestjs/swagger';

export class AdminSupportSummaryResponseDto {
  @ApiProperty()
  openTickets: number;

  @ApiProperty()
  criticalTickets: number;

  @ApiProperty()
  reviewingTickets: number;

  @ApiProperty()
  resolvedTickets: number;

  @ApiProperty()
  averageFirstResponseTimeHours: number;

  @ApiProperty()
  averageResolutionTimeHours: number;

  @ApiProperty()
  generatedAt: string;
}
