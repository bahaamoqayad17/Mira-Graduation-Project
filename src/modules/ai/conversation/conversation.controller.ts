import {
  Controller,
  Post,
  Body,
  UseGuards,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../../auth/guards/member-roles.guard';
import { GetBusinessId } from '../../businesses/decorators/get-business-id.decorator';
import { Types } from 'mongoose';
import { MiraConversationService } from '../agent-runtime';
import { AICostService } from '../cost/ai-cost.service';
import { ConversationsService } from '../../conversations/conversations.service';
import { MessagesService } from '../../messages/messages.service';
import { CustomersService } from '../../customers/customers.service';
import { BusinessesService } from '../../businesses/businesses.service';
import { ChatRequestDto } from './dto/chat-request.dto';
import { ChatResponseDto } from './dto/chat-response.dto';
import { ResetConversationDto } from './dto/reset-conversation.dto';
import type { ChatResponse } from '../agent-runtime';

@ApiTags('AI / Mira Assistant')
@Controller('ai/conversation')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class ConversationController {
  private readonly logger = new Logger(ConversationController.name);

  /** Shown when the LLM returns empty or only whitespace (avoids Message.content required + bad UX). */
  private static readonly DEFAULT_FALLBACK_EMPTY =
    "I couldn't generate a response for that. Please try again or rephrase your question.";

  /** Shown when the agent or LLM throws (e.g. API error, tool error). */
  private static readonly DEFAULT_FALLBACK_ERROR =
    'Sorry, something went wrong on my side. Please try again.';

  constructor(
    private miraConversationService: MiraConversationService,
    private aiCostService: AICostService,
    private conversationsService: ConversationsService,
    private messagesService: MessagesService,
    private customersService: CustomersService,
    private businessesService: BusinessesService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Chat with Mira AI assistant',
    description:
      'Send a message to Mira. Conversation is get-or-create per customer. Inbound and AI messages are saved. Same flow for SMS and frontend AI training.',
  })
  @ApiResponse({ status: 200, type: ChatResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  async chat(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() chatDto: ChatRequestDto,
  ): Promise<ChatResponseDto> {
    if (!chatDto.customerId && !chatDto.phoneNumber) {
      throw new BadRequestException(
        'Provide either customerId or phoneNumber to identify the customer.',
      );
    }

    let effectiveCustomerId: Types.ObjectId;
    if (chatDto.customerId) {
      await this.customersService.findOne(chatDto.customerId, businessId);
      effectiveCustomerId = new Types.ObjectId(chatDto.customerId);
    } else {
      const phone = (chatDto.phoneNumber ?? '').trim();
      if (!phone) {
        throw new BadRequestException(
          'Provide either customerId or phoneNumber to identify the customer.',
        );
      }
      let customer = await this.customersService.findByMobileNumber(
        businessId,
        phone,
      );
      if (!customer) {
        customer = await this.customersService.create(
          { name: 'Guest', mobile_number: phone },
          businessId,
        );
      }
      effectiveCustomerId = customer._id;
    }

    const conv = await this.conversationsService.findOrCreate(
      businessId,
      effectiveCustomerId,
      'dashboard',
    );
    const conversationId = conv._id;

    const inboundMessage = await this.messagesService.create(
      {
        conversation: conversationId,
        direction: 'inbound',
        sender: { kind: 'customer', ref: effectiveCustomerId.toString() },
        content: chatDto.message,
      },
      businessId,
    );

    let response: ChatResponse;
    const aiStartedAt = new Date();
    try {
      response = await this.miraConversationService.handle({
        message: chatDto.message,
        businessId,
        customerId: effectiveCustomerId,
        conversationId,
      });
    } catch (err) {
      this.logger.warn(
        'Runtime conversation service error, returning fallback',
        err,
      );

      const aiText = await this.resolveAiFallbackMessage(businessId, 'error');
      const fallbackFinishedAt = new Date();
      await this.messagesService.create(
        {
          conversation: conversationId,
          direction: 'outbound',
          sender: { kind: 'ai' },
          content: aiText,
          meta: {
            responseKey: 'system.fallback.error',
            intent: 'general',
            responseKind: 'error',
            humanizationMode: 'skip',
          },
          aiUsage: this.aiCostService.buildZeroUsage({
            status: 'failed',
            triggeredByMessage: inboundMessage._id,
            startedAt: aiStartedAt,
            finishedAt: fallbackFinishedAt,
          }),
        },
        businessId,
      );
      await this.conversationsService.updateLastMessage(conversationId, aiText);
      return {
        response: aiText,
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        conversationId,
        responseMeta: {
          responseKey: 'system.fallback.error',
          intent: 'general',
          responseKind: 'error',
          humanizationMode: 'skip',
        },
        customerId: effectiveCustomerId,
      };
    }

    // LLM can return null/empty after tool calls; empty string fails Message.content required
    const rawResponseText = (response.response ?? '').trim();
    const aiText =
      rawResponseText ||
      (await this.resolveAiFallbackMessage(businessId, 'empty'));
    const resolvedResponseMeta = rawResponseText
      ? (response.responseMeta ?? {
          responseKey: 'general.informational.full',
          intent: 'general',
          responseKind: 'informational',
          humanizationMode: 'full',
        })
      : {
          responseKey: 'system.fallback.empty',
          intent: 'general',
          responseKind: 'error',
          humanizationMode: 'skip',
        };
    const aiFinishedAt = new Date();
    await this.messagesService.create(
      {
        conversation: new Types.ObjectId(conversationId),
        direction: 'outbound',
        sender: { kind: 'ai' },
        content: aiText,
        meta: resolvedResponseMeta,
        aiUsage: this.aiCostService.buildMessageUsage({
          status: rawResponseText ? 'success' : 'partial',
          triggeredByMessage: inboundMessage._id,
          startedAt: aiStartedAt,
          finishedAt: aiFinishedAt,
          usage: response.usage,
          usageCalls: response.usageCalls,
          toolCalls: response.toolCalls,
        }),
      },
      businessId,
    );

    await this.conversationsService.updateLastMessage(conversationId, aiText);

    return {
      ...response,
      response: aiText,
      responseMeta: resolvedResponseMeta,
      conversationId: conversationId,
      customerId: effectiveCustomerId,
    };
  }

  @Post('reset')
  @ApiOperation({
    summary: 'Reset conversation messages for a customer',
    description:
      'Find the conversation for the given customerId (and business from headers), then delete all messages. Returns { deleted }. If no conversation exists, returns { deleted: 0 }.',
  })
  @ApiResponse({ status: 200, description: 'Returns { deleted: number }' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  async reset(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() dto: ResetConversationDto,
  ): Promise<{ deleted: number }> {
    await this.customersService.findOne(dto.customerId, businessId);

    const conv = await this.conversationsService.findByBusinessAndCustomer(
      businessId,
      new Types.ObjectId(dto.customerId),
    );
    if (!conv) {
      return { deleted: 0 };
    }

    const deleted = await this.messagesService.deleteByConversation(conv._id);
    await this.conversationsService.updateAIState(conv._id, null);
    return { deleted };
  }

  private async resolveAiFallbackMessage(
    businessId: Types.ObjectId,
    reason: 'empty' | 'error',
  ): Promise<string> {
    const defaultMessage =
      reason === 'error'
        ? ConversationController.DEFAULT_FALLBACK_ERROR
        : ConversationController.DEFAULT_FALLBACK_EMPTY;
    try {
      const settings = await this.businessesService.getAISettings(businessId);
      const customFallback = settings?.fallbackMessage?.trim();
      return customFallback || defaultMessage;
    } catch (error) {
      this.logger.warn(
        'Failed to resolve AI fallback message, using default',
        error,
      );
      return defaultMessage;
    }
  }
}
