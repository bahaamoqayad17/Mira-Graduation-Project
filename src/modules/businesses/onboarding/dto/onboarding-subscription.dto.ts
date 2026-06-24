import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsOptional, IsString } from 'class-validator';

export class OnboardingSubscriptionCheckoutDto {
  @ApiProperty({
    description: 'Selected SaaS plan id',
    example: '67b8a9fa1f4a9b0012ab3456',
  })
  @IsString()
  @IsMongoId()
  planId: string;

  @ApiPropertyOptional({
    description: 'Stripe success redirect URL after checkout',
    example: 'https://app.example.com/onboarding/subscription/success',
  })
  @IsOptional()
  @IsString()
  success_url?: string;

  @ApiPropertyOptional({
    description: 'Stripe cancel redirect URL after checkout',
    example: 'https://app.example.com/onboarding/subscription/cancel',
  })
  @IsOptional()
  @IsString()
  cancel_url?: string;
}

export class OnboardingPlanItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  code: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty({ type: [String] })
  features: string[];

  @ApiProperty()
  currency: string;

  @ApiProperty()
  amountCents: number;

  @ApiProperty()
  interval: string;
}

export class OnboardingPlansResponseDto {
  @ApiProperty({ type: [OnboardingPlanItemDto] })
  plans: OnboardingPlanItemDto[];
}

export class OnboardingSubscriptionCheckoutResponseDto {
  @ApiProperty()
  checkoutUrl: string;

  @ApiProperty()
  checkoutSessionId: string;

  @ApiProperty()
  subscriptionId: string;

  @ApiProperty({ type: OnboardingPlanItemDto })
  plan: OnboardingPlanItemDto;
}
