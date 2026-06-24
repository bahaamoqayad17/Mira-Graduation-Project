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

export class ResponseMetaDto {
  @ApiProperty()
  responseKey: string;

  @ApiPropertyOptional()
  intent?: string;

  @ApiPropertyOptional()
  responseKind?: string;

  @ApiPropertyOptional()
  pathTier?: string;

  @ApiPropertyOptional()
  humanizationMode?: string;

  @ApiPropertyOptional({
    description:
      'Present when an automatic customer feedback follow-up is available.',
  })
  feedbackPrompt?: {
    source: string;
    token: string;
    completedBookingFlows: number;
    message?: string;
  };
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
    type: ResponseMetaDto,
    description: 'AI response metadata used for style learning and overrides',
  })
  responseMeta?: ResponseMetaDto;

  @ApiPropertyOptional({
    description:
      'Customer ID. Returned when the client sent phoneNumber and a (new or existing) customer was resolved. Client should send this on subsequent requests.',
  })
  customerId?: Types.ObjectId;
}
