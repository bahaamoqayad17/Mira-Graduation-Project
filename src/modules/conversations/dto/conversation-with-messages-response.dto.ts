import { ApiProperty } from '@nestjs/swagger';
import { MessageResponseDto } from '../../messages/dto/message-response.dto';

/** Conversation fields returned by list/get (same as ConversationResponseDto plus messages when requested). */
export class ConversationWithMessagesResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string | object;

  @ApiProperty()
  customer: string | object;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false })
  lastMessageAt?: Date;

  @ApiProperty({ required: false })
  lastMessagePreview?: string;

  @ApiProperty({
    description: 'When true, AI agent does not reply in this conversation',
  })
  disable_ai_agent: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({
    type: [MessageResponseDto],
    description: 'Messages in chronological order',
  })
  messages: MessageResponseDto[];
}
