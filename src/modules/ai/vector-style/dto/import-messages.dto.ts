import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class ImportMessageItemDto {
  @ApiPropertyOptional({ enum: ['user', 'assistant'] })
  @IsOptional()
  @IsEnum(['user', 'assistant'])
  role?: 'user' | 'assistant';

  @ApiPropertyOptional({
    description: 'Message content (use content or message)',
  })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ enum: ['customer', 'business'] })
  @IsOptional()
  @IsEnum(['customer', 'business'])
  sender?: 'customer' | 'business';

  @ApiPropertyOptional({ description: 'Message text (alternative to content)' })
  @IsOptional()
  @IsString()
  message?: string;
}

export class ImportMessagesDto {
  @ApiProperty({
    type: [ImportMessageItemDto],
    description:
      'Array of messages (e.g. from WhatsApp export or manual). Use role/content or sender/message.',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportMessageItemDto)
  messages: ImportMessageItemDto[];
}
