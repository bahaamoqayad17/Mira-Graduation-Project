import { ApiProperty } from '@nestjs/swagger';
import {
  AdminBusinessOwnerDto,
  AdminBusinessSubscriptionDto,
} from './admin-businesses-response.dto';

export class AdminBusinessBillingCardDto {
  @ApiProperty({ required: false, nullable: true })
  brand?: string | null;

  @ApiProperty({ required: false, nullable: true })
  last4?: string | null;

  @ApiProperty({ required: false, nullable: true })
  expMonth?: number | null;

  @ApiProperty({ required: false, nullable: true })
  expYear?: number | null;

  @ApiProperty({ required: false, nullable: true })
  country?: string | null;

  @ApiProperty({ required: false, nullable: true })
  funding?: string | null;
}

export class AdminBusinessBillingDto {
  @ApiProperty({ required: false, nullable: true })
  stripeCustomerId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  defaultPaymentMethodId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  setupIntentStatus?: string | null;

  @ApiProperty({ required: false, nullable: true })
  autoChargeReadyAt?: string | null;

  @ApiProperty({ type: AdminBusinessBillingCardDto, required: false, nullable: true })
  paymentMethodCard?: AdminBusinessBillingCardDto | null;
}

export class AdminBusinessOnboardingStatusDto {
  @ApiProperty()
  businessCreated: boolean;

  @ApiProperty()
  availabilityConfigured: boolean;

  @ApiProperty()
  businessHoursSeeded: boolean;

  @ApiProperty()
  aiSettingsCreated: boolean;

  @ApiProperty()
  billingMethodSaved: boolean;

  @ApiProperty()
  billingConsentAccepted: boolean;

  @ApiProperty()
  miraStandardAccepted: boolean;

  @ApiProperty()
  activated: boolean;
}

export class AdminBusinessOnboardingDto {
  @ApiProperty({ required: false, nullable: true })
  source?: string | null;

  @ApiProperty({ required: false, nullable: true })
  ownerRole?: string | null;

  @ApiProperty({ required: false, nullable: true })
  state?: string | null;

  @ApiProperty({ required: false, nullable: true })
  availabilityPreset?: string | null;

  @ApiProperty({ type: [String] })
  preferences: string[];

  @ApiProperty({ required: false, nullable: true })
  businessHoursSeededAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  activationRequestedAt?: string | null;

  @ApiProperty({
    type: AdminBusinessOnboardingStatusDto,
    required: false,
    nullable: true,
  })
  setupStatus?: AdminBusinessOnboardingStatusDto | null;

  @ApiProperty({ required: false, nullable: true })
  activatedAt?: string | null;
}

export class AdminBusinessLatestActivationInvoiceDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  invoiceType: string;

  @ApiProperty()
  amountUsd: number;

  @ApiProperty({ required: false, nullable: true })
  dueAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paidAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paymentIntentId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paymentLinkUrl?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastFailureMessage?: string | null;
}

export class AdminBusinessLatestActivationPaymentAttemptDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  trigger: string;

  @ApiProperty()
  amountUsd: number;

  @ApiProperty()
  attemptedAt: string;

  @ApiProperty({ required: false, nullable: true })
  completedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paymentIntentId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  paymentMethodId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  failureCode?: string | null;

  @ApiProperty({ required: false, nullable: true })
  failureMessage?: string | null;
}

export class AdminBusinessTwilioProvisioningDto {
  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  phoneNumber?: string | null;

  @ApiProperty({ required: false, nullable: true })
  phoneNumberSid?: string | null;

  @ApiProperty({ required: false, nullable: true })
  messagingServiceSid?: string | null;

  @ApiProperty({ required: false, nullable: true })
  campaignLinkedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  provisionedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  failureMessage?: string | null;
}

export class AdminBusinessIntegrationSnapshotDto {
  @ApiProperty({ required: false, nullable: true })
  stripeConnectAccountId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  twilioMobileNumber?: string | null;

  @ApiProperty({ required: false, nullable: true })
  twilioProvisionStatus?: string | null;

  @ApiProperty({ required: false, nullable: true })
  squareMerchantId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  squareLocationId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  squareEnvironment?: string | null;
}

export class AdminBusinessAddressDto {
  @ApiProperty({ required: false, nullable: true })
  street?: string | null;

  @ApiProperty({ required: false, nullable: true })
  city?: string | null;

  @ApiProperty({ required: false, nullable: true })
  state?: string | null;

  @ApiProperty({ required: false, nullable: true })
  zip?: string | null;

  @ApiProperty({ required: false, nullable: true })
  country?: string | null;
}

export class AdminBusinessDetailResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  mobile_number: string;

  @ApiProperty({ required: false, nullable: true })
  description?: string | null;

  @ApiProperty({ required: false, nullable: true })
  logoUrl?: string | null;

  @ApiProperty({ type: AdminBusinessAddressDto, required: false, nullable: true })
  address?: AdminBusinessAddressDto | null;

  @ApiProperty()
  business_type: string;

  @ApiProperty()
  timezone: string;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  miraStatus?: string | null;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  isDemo: boolean;

  @ApiProperty({ required: false, nullable: true })
  website?: string | null;

  @ApiProperty({ type: [String] })
  social_media_urls: string[];

  @ApiProperty()
  calendar_provider: string;

  @ApiProperty({ type: AdminBusinessOwnerDto })
  owner: AdminBusinessOwnerDto;

  @ApiProperty({ type: AdminBusinessSubscriptionDto })
  subscription: AdminBusinessSubscriptionDto;

  @ApiProperty({ type: AdminBusinessBillingDto, required: false, nullable: true })
  billing?: AdminBusinessBillingDto | null;

  @ApiProperty({
    type: AdminBusinessOnboardingDto,
    required: false,
    nullable: true,
  })
  onboarding?: AdminBusinessOnboardingDto | null;

  @ApiProperty({
    type: AdminBusinessIntegrationSnapshotDto,
    required: false,
    nullable: true,
  })
  integrations?: AdminBusinessIntegrationSnapshotDto | null;

  @ApiProperty({
    type: AdminBusinessLatestActivationInvoiceDto,
    required: false,
    nullable: true,
  })
  latestActivationInvoice?: AdminBusinessLatestActivationInvoiceDto | null;

  @ApiProperty({
    type: AdminBusinessLatestActivationPaymentAttemptDto,
    required: false,
    nullable: true,
  })
  latestActivationPaymentAttempt?:
    | AdminBusinessLatestActivationPaymentAttemptDto
    | null;

  @ApiProperty({
    type: AdminBusinessTwilioProvisioningDto,
    required: false,
    nullable: true,
  })
  twilioProvisioning?: AdminBusinessTwilioProvisioningDto | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}
