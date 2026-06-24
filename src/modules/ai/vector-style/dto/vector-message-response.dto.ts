import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class VectorMessageItemDto {
  @ApiProperty({ description: 'Point id in the vector DB' })
  id: string;

  @ApiProperty({
    enum: ['preferred', 'import'],
    description:
      'Type of message: preferred (correction) or import (historical)',
  })
  type: 'preferred' | 'import';

  @ApiPropertyOptional({
    description: 'Customer/user message (preferred only)',
  })
  userMessage?: string;

  @ApiPropertyOptional({ description: 'Original AI response (preferred only)' })
  originalResponse?: string;

  @ApiPropertyOptional({
    description: 'Preferred/correct response (preferred only)',
  })
  preferredResponse?: string;

  @ApiPropertyOptional({ description: 'Message content (import only)' })
  content?: string;

  @ApiPropertyOptional({ description: 'Created at (ISO string)' })
  createdAt?: string;
}

export class GetAllVectorMessagesResponseDto {
  @ApiProperty({ type: [VectorMessageItemDto] })
  messages: VectorMessageItemDto[];
}
