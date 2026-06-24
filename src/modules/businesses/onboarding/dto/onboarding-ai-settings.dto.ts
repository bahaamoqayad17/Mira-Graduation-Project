import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  MaxLength,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AI_TONE_VALUES } from '../../constants/ai-tone.constants';

/**
 * Matches AISettings schema. Used for onboarding step 2 (AI settings).
 */
export class OnboardingAISettingsDto {
  @ApiPropertyOptional({
    example: 'Welcome! How can I help you today?',
    maxLength: 5000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  greetingMessage?: string;

  @ApiPropertyOptional({
    example: "I'm sorry, I didn't understand. Could you please rephrase?",
    maxLength: 5000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  fallbackMessage?: string;

  @ApiPropertyOptional({
    enum: AI_TONE_VALUES,
    default: 'professional',
  })
  @IsOptional()
  @IsEnum(AI_TONE_VALUES)
  tone?: string;

  @ApiPropertyOptional({
    enum: ['short', 'medium', 'long'],
    default: 'medium',
  })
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

  @ApiPropertyOptional({
    example: 'Custom prompt for the AI',
    maxLength: 10000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  customPrompt?: string;
}
