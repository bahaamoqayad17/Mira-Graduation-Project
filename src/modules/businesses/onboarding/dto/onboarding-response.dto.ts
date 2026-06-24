import { ApiProperty } from '@nestjs/swagger';
import { AISettingsResponseDto } from '../../dto/ai-settings-response.dto';

export class OnboardingAISettingsResponseDto {
  @ApiProperty({ type: () => AISettingsResponseDto })
  aiSettings: AISettingsResponseDto;
}

export class OnboardingStripeResponseDto {
  @ApiProperty()
  stripeAccount: {
    id: string;
    accountId: string;
    onboardingUrl?: string;
    detailsSubmitted: boolean;
  };

  @ApiProperty()
  business: {
    id: string;
    stripeConnectAccountId?: string;
  };
}

export class OnboardingStripeStatusResponseDto {
  @ApiProperty()
  stripeAccount: {
    connected: boolean;
    accountId?: string;
    detailsSubmitted: boolean;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    cardPaymentsCapability?: string;
    transfersCapability?: string;
    currentlyDue: string[];
    eventuallyDue: string[];
    pastDue: string[];
    pendingVerification: string[];
    disabledReason?: string;
    isFullyOnboarded: boolean;
    onboardingUrl?: string;
  };

  @ApiProperty()
  business: {
    id: string;
    stripeConnectAccountId?: string;
  };
}

export class OnboardingCalendarProviderResponseDto {
  @ApiProperty()
  business: {
    id: string;
    calendar_provider: string;
    square?: {
      id?: string;
      client?: string;
    };
  };
}
