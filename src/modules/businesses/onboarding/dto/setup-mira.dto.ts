import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsBoolean,
  IsEmail,
  IsArray,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class SetupMiraRegisterUserDto {
  @ApiProperty({ example: 'Sara Ali' })
  @IsString()
  @Length(2, 120)
  name: string;

  @ApiProperty({ example: 'sara@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '+15555555555' })
  @IsString()
  @Length(7, 32)
  mobile_number: string;

  @ApiProperty({ example: 'strong-password', minLength: 8 })
  @IsString()
  @Length(8, 128)
  password: string;
}

class SetupMiraBusinessAddressDto {
  @ApiPropertyOptional({ example: '123 Main St' })
  @IsOptional()
  @IsString()
  street?: string;

  @ApiPropertyOptional({ example: 'Clifton' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'NJ' })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional({ example: '07011' })
  @IsOptional()
  @IsString()
  zip?: string;

  @ApiPropertyOptional({ example: 'US' })
  @IsOptional()
  @IsString()
  country?: string;
}

class SetupMiraBusinessDto {
  @ApiProperty({ example: 'Sara\'s Studio' })
  @IsString()
  @Length(2, 150)
  name: string;

  @ApiProperty({ example: 'barber' })
  @IsString()
  business_type: string;

  @ApiPropertyOptional({ example: 'Private barber studio focused on premium appointments.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: '+15555555556' })
  @IsString()
  mobile_number: string;

  @ApiProperty({ example: 'studio@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ type: SetupMiraBusinessAddressDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => SetupMiraBusinessAddressDto)
  address?: SetupMiraBusinessAddressDto;

  @ApiProperty({ example: 'America/New_York' })
  @IsString()
  timezone: string;

  @ApiPropertyOptional({ example: 'owner' })
  @IsOptional()
  @IsString()
  ownerRole?: string;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ example: 'https://sarastudio.com' })
  @IsOptional()
  @IsUrl({ require_protocol: true }, { message: 'website must be a valid URL' })
  website?: string;

  @ApiPropertyOptional({ type: [String], example: ['https://instagram.com/sarastudio'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsUrl({ require_protocol: true }, { each: true })
  social_media_urls?: string[];
}

class SetupMiraBillingSetupIntentDto {
  @ApiProperty({ example: 'business_123' })
  @IsString()
  businessId: string;

  @ApiProperty({ example: 'Sara Ali' })
  @IsString()
  @Length(2, 120)
  cardholderName: string;
}

class SetupMiraMiraStandardConsentDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  accepted: boolean;

  @ApiProperty({ example: '2026-06-setup-standard-v1' })
  @IsString()
  version: string;
}

class SetupMiraBillingConsentDto {
  @ApiProperty({ example: 'seti_123' })
  @IsString()
  setupIntentId: string;

  @ApiProperty({ example: 'pm_123' })
  @IsString()
  paymentMethodId: string;

  @ApiProperty({ example: 'cus_123' })
  @IsString()
  stripeCustomerId: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  billingAcknowledged: boolean;

  @ApiProperty({ example: '2026-06-mira-basic-usage-v1' })
  @IsString()
  billingTermsVersion: string;
}

class SetupMiraActivateDto {
  @ApiProperty({ example: 'business_123' })
  @IsString()
  businessId: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(25)
  @IsString({ each: true })
  preferences: string[];

  @ApiProperty({ type: SetupMiraMiraStandardConsentDto })
  @IsObject()
  @ValidateNested()
  @Type(() => SetupMiraMiraStandardConsentDto)
  miraStandard: SetupMiraMiraStandardConsentDto;

  @ApiProperty({ type: SetupMiraBillingConsentDto })
  @IsObject()
  @ValidateNested()
  @Type(() => SetupMiraBillingConsentDto)
  billing: SetupMiraBillingConsentDto;
}

export class SetupMiraUserResponseDto {
  @ApiProperty()
  access_token: string;

  @ApiProperty()
  user: {
    id: string;
    name: string;
    email: string;
    mobile_number: string;
    role: string;
  };
}

export class SetupMiraBusinessResponseDto {
  @ApiProperty()
  business: {
    id: string;
    name: string;
    status: string;
    miraStatus: string;
    timezone: string;
    currency: string;
  };

  @ApiProperty()
  businessHours: {
    seeded: boolean;
    source: string;
    timezone: string;
    summary: string;
  };

  @ApiProperty()
  aiSettings: {
    created: boolean;
    tone: string;
    responseLength: string;
  };

  @ApiProperty()
  setupStatus: {
    billing: boolean;
    businessHours: boolean;
    aiSettings: boolean;
    services: boolean;
    providers: boolean;
    calendar: boolean;
    phoneNumber: boolean;
  };
}

export class SetupMiraBillingSetupIntentResponseDto {
  @ApiProperty()
  stripeCustomerId: string;

  @ApiProperty()
  setupIntentId: string;

  @ApiProperty()
  clientSecret: string;
}

export class SetupMiraActivateResponseDto {
  @ApiProperty()
  status: string;

  @ApiProperty()
  businessId: string;

  @ApiProperty()
  billingSetupCompleted: boolean;

  @ApiProperty()
  activationPaymentSucceeded: boolean;

  @ApiProperty()
  businessActivated: boolean;

  @ApiProperty()
  twilioProvisioningSucceeded: boolean;

  @ApiProperty()
  requiresManualTwilioSetup: boolean;

  @ApiProperty({ required: false, nullable: true })
  twilioPhoneNumber?: string | null;

  @ApiProperty()
  message: string;

  @ApiProperty()
  business: {
    id: string;
    name: string;
    status: string;
    miraStatus: string;
  };

  @ApiProperty()
  subscription: {
    id: string;
    provider: string;
    status: string;
    planCode: string;
    baseAmountCents: number;
    providerSeatAmountCents: number;
    usageAmountCents: number;
    currency: string;
    interval: string;
  };

  @ApiProperty()
  activationInvoice: {
    id: string;
    status: string;
    amountUsd: number;
    paymentIntentId?: string | null;
  };

  @ApiProperty()
  twilioProvisioning: {
    status: string;
    phoneNumber?: string | null;
    messagingServiceSid?: string | null;
    failureMessage?: string | null;
  };

  @ApiProperty()
  redirectTo: string;
}

export class SetupMiraStatusResponseDto {
  @ApiProperty()
  businessId: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  activationStatus: string;

  @ApiProperty()
  liveBookingReady: boolean;

  @ApiProperty()
  requiresManualTwilioSetup: boolean;

  @ApiProperty()
  message: string;

  @ApiProperty()
  setupStatus: {
    business: boolean;
    businessHours: boolean;
    billing: boolean;
    miraStandard: boolean;
    activated: boolean;
  };

  @ApiProperty()
  billing: {
    stripeCustomerId: string | null;
    setupIntentId: string | null;
    paymentMethodSaved: boolean;
  };

  @ApiProperty()
  twilio: {
    provisioned: boolean;
    requiresManualSetup: boolean;
    phoneNumber: string | null;
  };

  @ApiProperty()
  tasks: {
    businessHours: boolean;
    aiSettings: boolean;
    billing: boolean;
    services: boolean;
    providers: boolean;
    calendar: boolean;
    phoneNumber: boolean;
  };
}

export {
  SetupMiraRegisterUserDto,
  SetupMiraBusinessDto,
  SetupMiraBillingSetupIntentDto,
  SetupMiraActivateDto,
  SetupMiraBusinessAddressDto,
};
