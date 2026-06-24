import { IsString, IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class CreateMessageDto {
  @ApiProperty()
  @IsString()
  conversation: Types.ObjectId;

  @ApiProperty({ enum: ['inbound', 'outbound'] })
  @IsEnum(['inbound', 'outbound'])
  direction: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  sender?: {
    kind?: string;
    ref?: string;
    label?: string;
  };

  @ApiProperty()
  @IsString()
  content: string;

  @ApiPropertyOptional({
    description: 'AI response metadata for personalization and analytics',
  })
  @IsOptional()
  @IsObject()
  meta?: {
    responseKey?: string;
    intent?: string;
    responseKind?: string;
    pathTier?: string;
    humanizationMode?: string;
  };

  @ApiPropertyOptional({
    description:
      'Embedded AI usage and estimated cost details for outbound AI messages',
  })
  @IsOptional()
  @IsObject()
  aiUsage?: Record<string, unknown>;
}
