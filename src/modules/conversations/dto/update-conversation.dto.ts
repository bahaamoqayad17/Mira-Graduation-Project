import { PartialType } from '@nestjs/swagger';
import { CreateConversationDto } from './create-conversation.dto';
import { IsOptional, IsEnum, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateConversationDto extends PartialType(CreateConversationDto) {
  @ApiProperty({ enum: ['active', 'resolved', 'archived'], required: false })
  @IsOptional()
  @IsEnum(['active', 'resolved', 'archived'])
  status?: string;

  @ApiProperty({
    description: 'When true, AI agent will not reply in this conversation',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  disable_ai_agent?: boolean;
}
