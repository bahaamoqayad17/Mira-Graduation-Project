import { ApiProperty } from '@nestjs/swagger';

export class AdminBillingPricingPlanDto {
  @ApiProperty()
  code: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  baseAmountUsd: number;

  @ApiProperty()
  providerSeatAmountUsd: number;

  @ApiProperty()
  confirmedBookingUsageAmountUsd: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  interval: string;

  @ApiProperty({ type: [String] })
  notes: string[];

  @ApiProperty()
  billingEntity: string;

  @ApiProperty()
  invoiceStrategy: string;
}

export class AdminBillingPricingResponseDto {
  @ApiProperty({ type: AdminBillingPricingPlanDto })
  plan: AdminBillingPricingPlanDto;

  @ApiProperty()
  generatedAt: string;
}
