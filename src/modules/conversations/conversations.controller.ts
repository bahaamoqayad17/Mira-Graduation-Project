import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';
import { ConversationResponseDto } from './dto/conversation-response.dto';
import { ConversationWithMessagesResponseDto } from './dto/conversation-with-messages-response.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { MessageResponseDto } from '../messages/dto/message-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';

@ApiTags('Conversations')
@Controller('conversations')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Create a new conversation' })
  @ApiResponse({ status: 201, type: ConversationResponseDto })
  create(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() createConversationDto: CreateConversationDto,
  ) {
    return this.conversationsService.create(
      createConversationDto,
      businessId.toString(),
    );
  }

  @Get()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'List all conversations with messages',
    description:
      'Returns all conversations for the business, each including its messages in chronological order.',
  })
  @ApiResponse({ status: 200, type: [ConversationWithMessagesResponseDto] })
  findAll(@GetBusinessId() businessId: Types.ObjectId) {
    return this.conversationsService.findAllWithMessages(businessId);
  }

  @Get(':id')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Get a conversation by ID with messages',
    description: 'Returns a single conversation and its messages.',
  })
  @ApiResponse({ status: 200, type: ConversationWithMessagesResponseDto })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  findOne(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.conversationsService.findOneWithMessages(id, businessId);
  }

  @Patch(':id')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Update a conversation (status, disable_ai_agent)' })
  @ApiResponse({ status: 200, type: ConversationResponseDto })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  update(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() updateConversationDto: UpdateConversationDto,
  ) {
    return this.conversationsService.update(
      id,
      businessId,
      updateConversationDto,
    );
  }

  @Patch(':id/toggle-ai')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Toggle AI agent for conversation',
    description:
      'Flips disable_ai_agent (when true, AI will not reply in this conversation).',
  })
  @ApiResponse({ status: 200, type: ConversationResponseDto })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  toggleDisableAi(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.conversationsService.toggleDisableAiAgent(id, businessId);
  }

  @Post(':id/messages')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Send a message to a conversation',
    description:
      'Creates a message in the conversation and updates lastMessage. Default direction is outbound.',
  })
  @ApiResponse({ status: 201, type: MessageResponseDto })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  sendMessage(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() sendMessageDto: SendMessageDto,
  ) {
    return this.conversationsService.sendMessage(
      id,
      businessId,
      sendMessageDto,
    );
  }

  @Delete(':id')
  @MemberRoles('admin', 'owner')
  @ApiOperation({ summary: 'Delete a conversation' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  remove(@GetBusinessId() businessId: Types.ObjectId, @Param('id') id: string) {
    return this.conversationsService.remove(id, businessId);
  }
}
