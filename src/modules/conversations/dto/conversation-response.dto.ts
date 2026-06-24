import { ApiProperty } from '@nestjs/swagger';

export class ConversationResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string;

  @ApiProperty()
  customer: string;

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
}
