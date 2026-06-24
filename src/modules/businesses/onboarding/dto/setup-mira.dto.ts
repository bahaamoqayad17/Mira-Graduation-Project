import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export const SETUP_MIRA_AVAILABILITY_PRESETS = [
  'standard',
  'extended',
  'weekend_friendly',
  'custom',
] as const;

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

class SetupMiraBusinessWeeklyBreakDto {
  @ApiPropertyOptional({ example: 'Lunch' })
  @IsOptional()
  @IsString()
  label?: string;

  @ApiProperty({ example: '12:00' })
  @IsString()
  start: string;

  @ApiProperty({ example: '13:00' })
  @IsString()
  end: string;
}

class SetupMiraBusinessWeeklyDayDto {
  @ApiProperty({ example: 1, description: '0 = Sunday, 6 = Saturday' })
  @IsNumber()
  @Min(0)
  @Max(6)
  day: number;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiProperty({ example: '09:00' })
  @IsString()
  open: string;

  @ApiProperty({ example: '18:00' })
  @IsString()
  close: string;

  @ApiProperty({ type: [SetupMiraBusinessWeeklyBreakDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SetupMiraBusinessWeeklyBreakDto)
  breaks?: SetupMiraBusinessWeeklyBreakDto[];
}

class SetupMiraAvailabilityDto {
  @ApiProperty({
    enum: SETUP_MIRA_AVAILABILITY_PRESETS,
    example: 'standard',
  })
  @IsEnum(SETUP_MIRA_AVAILABILITY_PRESETS)
  preset: (typeof SETUP_MIRA_AVAILABILITY_PRESETS)[number];

  @ApiProperty({ example: 'America/New_York' })
  @IsString()
  timezone: string;

  @ApiPropertyOptional({
    type: [SetupMiraBusinessWeeklyDayDto],
    description: 'Required when preset is custom',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => SetupMiraBusinessWeeklyDayDto)
  weekly?: SetupMiraBusinessWeeklyDayDto[];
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

  @ApiProperty({ type: () => SetupMiraAvailabilityDto })
  @IsObject()
  @ValidateNested()
  @Type(() => SetupMiraAvailabilityDto)
  availability: SetupMiraAvailabilityDto;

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
  availability: {
    preset: string;
    timezone: string;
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
    availability: boolean;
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
  redirectTo: string;
}

export class SetupMiraStatusResponseDto {
  @ApiProperty()
  businessId: string;

  @ApiProperty()
  activationStatus: string;

  @ApiProperty()
  liveBookingReady: boolean;

  @ApiProperty()
  tasks: {
    billing: boolean;
    availability: boolean;
    aiSettings: boolean;
    services: boolean;
    providers: boolean;
    calendar: boolean;
    phoneNumber: boolean;
  };
}

export {
  SetupMiraRegisterUserDto,
  SetupMiraBusinessDto,
  SetupMiraAvailabilityDto,
  SetupMiraBillingSetupIntentDto,
  SetupMiraActivateDto,
  SetupMiraBusinessAddressDto,
  SetupMiraBusinessWeeklyDayDto,
  SetupMiraBusinessWeeklyBreakDto,
};
