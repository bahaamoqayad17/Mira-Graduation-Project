import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AI_TONE_VALUES } from '../constants/ai-tone.constants';

export class AISettingsResponseDto {
  @ApiProperty({ description: 'AI settings document id' })
  id: string;

  @ApiPropertyOptional({ example: 'Welcome! How can I help you today?' })
  greetingMessage?: string;

  @ApiPropertyOptional({
    example: "I'm sorry, I didn't understand. Could you please rephrase?",
  })
  fallbackMessage?: string;

  @ApiPropertyOptional({
    enum: AI_TONE_VALUES,
    default: 'professional',
  })
  tone?: string;

  @ApiPropertyOptional({
    enum: ['short', 'medium', 'long'],
    default: 'medium',
  })
  responseLength?: string;

  @ApiPropertyOptional({ example: false })
  useEmojis?: boolean;

  @ApiPropertyOptional({ example: false })
  alwaysGreetByName?: boolean;
  @ApiPropertyOptional({ example: true })
  askForPaymentBeforeConfirm?: boolean;

  @ApiPropertyOptional({ example: 'Custom prompt for the AI' })
  customPrompt?: string;

  @ApiPropertyOptional({ description: 'Created at (ISO string)' })
  createdAt?: string;

  @ApiPropertyOptional({ description: 'Updated at (ISO string)' })
  updatedAt?: string;
}
