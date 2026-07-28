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
    description:
      'Embedded AI usage and estimated cost details for outbound AI messages',
  })
  @IsOptional()
  @IsObject()
  aiUsage?: Record<string, unknown>;

  @ApiPropertyOptional({
    description:
      'Normalized operational cost summary for this message (AI, Twilio, total)',
  })
  @IsOptional()
  @IsObject()
  cost?: Record<string, unknown>;
}
