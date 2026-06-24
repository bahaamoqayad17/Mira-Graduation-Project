import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Validate } from 'class-validator';
import { IsValidUrlConstraint } from './onboarding-stripe.dto';

export class OnboardingStripeStatusDto {
  @ApiPropertyOptional({
    example: 'http://localhost:3000/onboarding/stripe-return',
    description:
      'Optional URL used to generate a new Stripe onboarding link when account is incomplete',
  })
  @IsOptional()
  @IsString({ message: 'return_link must be a string' })
  @Validate(IsValidUrlConstraint)
  return_link?: string;
}
