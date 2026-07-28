import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class ToolCallDto {
  @ApiProperty()
  name: string;

  @ApiProperty()
  arguments: any;

  @ApiProperty()
  result: any;
}

export class UsageDto {
  @ApiProperty()
  promptTokens: number;

  @ApiProperty()
  completionTokens: number;

  @ApiProperty()
  totalTokens: number;
}

export class ChatResponseDto {
  @ApiProperty({
    description: 'Mira AI response',
    example:
      'I can help you book a haircut! Let me check our availability for tomorrow.',
  })
  response: string;

  @ApiPropertyOptional({
    type: [ToolCallDto],
    description: 'Tool calls executed during the conversation',
  })
  toolCalls?: ToolCallDto[];

  @ApiProperty({ type: UsageDto })
  usage: UsageDto;

  @ApiPropertyOptional({
    description: 'Conversation ID for continuing the conversation',
  })
  conversationId?: Types.ObjectId;

  @ApiPropertyOptional({
    description:
      'Customer ID. Returned when the client sent phoneNumber and a (new or existing) customer was resolved. Client should send this on subsequent requests.',
  })
  customerId?: Types.ObjectId;
}
