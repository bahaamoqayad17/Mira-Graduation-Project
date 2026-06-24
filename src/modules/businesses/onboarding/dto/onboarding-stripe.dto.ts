import {
  IsString,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

@ValidatorConstraint({ name: 'isValidUrl', async: false })
export class IsValidUrlConstraint implements ValidatorConstraintInterface {
  validate(url: string): boolean {
    if (typeof url !== 'string') {
      return false;
    }

    try {
      const urlObj = new URL(url);
      // Only allow http and https protocols
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }

  defaultMessage(): string {
    return 'return_link must be a valid URL with http or https protocol (e.g., http://localhost:3000/onboarding?step=4)';
  }
}

export class OnboardingStripeDto {
  @ApiProperty({
    example: 'http://localhost:3000/onboarding/stripe-return',
    description: 'URL to redirect user after Stripe onboarding completion',
  })
  @IsString({ message: 'return_link must be a string' })
  @Validate(IsValidUrlConstraint)
  return_link: string;
}
