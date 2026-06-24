import { ApiProperty } from '@nestjs/swagger';

export class AdminFeedbackSummaryResponseDto {
  @ApiProperty()
  customerFeedbackCount: number;

  @ApiProperty()
  providerFeedbackCount: number;

  @ApiProperty()
  totalFeedbackCount: number;

  @ApiProperty()
  customerPositiveRate: number;

  @ApiProperty()
  providerPositiveRate: number;

  @ApiProperty()
  averageCompletedBookingFlows: number;

  @ApiProperty()
  generatedAt: string;
}
