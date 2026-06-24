import {
  IsString,
  IsOptional,
  IsObject,
  ValidateNested,
  IsEnum,
  IsBoolean,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AI_TONE_VALUES } from '../../constants/ai-tone.constants';

class ContactDto {
  @ApiPropertyOptional({ example: '+1234567890' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'info@business.com' })
  @IsOptional()
  @IsString()
  email?: string;
}

class AddressDto {
  @ApiPropertyOptional({ example: '123 Main St' })
  @IsOptional()
  @IsString()
  street?: string;

  @ApiPropertyOptional({ example: 'New York' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'NY' })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional({ example: '10001' })
  @IsOptional()
  @IsString()
  zip?: string;

  @ApiPropertyOptional({ example: 'USA' })
  @IsOptional()
  @IsString()
  country?: string;
}

/**
 * Matches AISettings schema. Used in onboarding details.
 */
class AISettingsDto {
  @ApiPropertyOptional({ example: 'Welcome! How can I help you today?' })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  greetingMessage?: string;

  @ApiPropertyOptional({
    example: "I'm sorry, I didn't understand. Could you please rephrase?",
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  fallbackMessage?: string;

  @ApiPropertyOptional({ enum: AI_TONE_VALUES, default: 'professional' })
  @IsOptional()
  @IsEnum(AI_TONE_VALUES)
  tone?: string;

  @ApiPropertyOptional({ enum: ['short', 'medium', 'long'], default: 'medium' })
  @IsOptional()
  @IsEnum(['short', 'medium', 'long'])
  responseLength?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  useEmojis?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  alwaysGreetByName?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  askForPaymentBeforeConfirm?: boolean;

  @ApiPropertyOptional({ example: 'Custom prompt for the AI' })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  customPrompt?: string;
}

export class OnboardingDetailsDto {
  @ApiPropertyOptional({ example: 'My Business Name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'A great business description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'https://example.com/logo.png' })
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional({ type: ContactDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ContactDto)
  contact?: ContactDto;

  @ApiPropertyOptional({ type: AddressDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AddressDto)
  address?: AddressDto;

  @ApiPropertyOptional({ example: 'America/New_York' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ type: AISettingsDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AISettingsDto)
  aiSettings?: AISettingsDto;
}
