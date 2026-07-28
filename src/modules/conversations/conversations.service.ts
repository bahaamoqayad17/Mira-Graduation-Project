import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Conversation,
  ConversationDocument,
  ConversationAIState,
} from './schemas/conversation.schema';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';
import { MessagesService } from '../messages/messages.service';
import { SendMessageDto } from './dto/send-message.dto';
import type { MessageDocument } from '../messages/schemas/message.schema';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectModel(Conversation.name)
    private conversationModel: Model<ConversationDocument>,
    private messagesService: MessagesService,
  ) {}

  /**
   * Find conversation by (business, customer). Returns null if not found.
   */
  async findByBusinessAndCustomer(
    businessId: Types.ObjectId,
    customerId: Types.ObjectId,
  ): Promise<ConversationDocument | null> {
    return this.conversationModel
      .findOne({ business: businessId, customer: customerId })
      .exec();
  }

  /**
   * Find existing conversation by (business, customer) or create one.
   * One conversation per customer per business. Used by both SMS and frontend AI training.
   */
  async findOrCreate(
    businessId: Types.ObjectId,
    customerId: Types.ObjectId,
    channel: 'sms' | 'dashboard' | 'whatsapp',
  ): Promise<ConversationDocument> {
    const existing = await this.conversationModel
      .findOne({ business: businessId, customer: customerId })
      .exec();
    if (existing) {
      if (existing.channel !== channel) {
        existing.channel = channel;
        await existing.save();
      }
      return existing;
    }
    const conversation = new this.conversationModel({
      business: businessId,
      customer: customerId,
      channel,
      status: 'active',
    });
    return conversation.save();
  }

  async updateLastMessage(
    conversationId: Types.ObjectId,
    preview: string,
  ): Promise<ConversationDocument> {
    const truncated =
      preview.length > 200 ? preview.slice(0, 197) + '...' : preview;
    return this.conversationModel
      .findByIdAndUpdate(
        conversationId,
        {
          lastMessageAt: new Date(),
          lastMessagePreview: truncated,
        },
        { new: true },
      )
      .exec() as Promise<ConversationDocument>;
  }

  async getAIState(
    conversationId: Types.ObjectId,
  ): Promise<ConversationAIState | undefined> {
    const row = await this.conversationModel
      .findById(conversationId)
      .select('aiState')
      .lean()
      .exec();
    if (!row || typeof row !== 'object') return undefined;

    const aiState = (row as { aiState?: ConversationAIState }).aiState;
    if (!aiState || typeof aiState !== 'object') return undefined;
    return aiState;
  }

  async updateAIState(
    conversationId: Types.ObjectId,
    aiState?: ConversationAIState | null,
  ): Promise<void> {
    if (!aiState) {
      await this.conversationModel
        .updateOne(
          { _id: conversationId },
          { $unset: { aiState: 1 } },
          { strict: false },
        )
        .exec();
      return;
    }

    await this.conversationModel
      .updateOne(
        { _id: conversationId },
        {
          $set: {
            aiState: {
              ...aiState,
              schemaVersion: aiState.schemaVersion ?? 'ai_state.v1',
              updatedAt: new Date(),
            },
          },
        },
        { strict: false },
      )
      .exec();
  }

  async create(
    createConversationDto: CreateConversationDto,
    businessId: string,
  ): Promise<ConversationDocument> {
    const conversation = new this.conversationModel({
      ...createConversationDto,
      business: businessId,
      channel: createConversationDto.channel || 'sms',
    });
    return conversation.save();
  }

  async findAll(
    businessId?: string | Types.ObjectId,
  ): Promise<ConversationDocument[]> {
    const query = businessId ? { business: businessId } : {};
    return this.conversationModel
      .find(query)
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .exec();
  }

  async findOne(id: string): Promise<ConversationDocument> {
    const conversation = await this.conversationModel
      .findById(id)
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .exec();
    if (!conversation) {
      throw new NotFoundException(`Conversation with ID ${id} not found`);
    }
    return conversation;
  }

  /** Find conversation by ID; throws if not found or not belonging to business. */
  async findOneByBusiness(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<ConversationDocument> {
    const conversation = await this.conversationModel
      .findOne({ _id: id, business: businessId })
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .exec();
    if (!conversation) {
      throw new NotFoundException(
        `Conversation with ID ${id} not found for this business.`,
      );
    }
    return conversation;
  }

  /** List all conversations for a business, each with its messages (chronological). */
  async findAllWithMessages(
    businessId: Types.ObjectId,
  ): Promise<Array<Record<string, unknown> & { messages: MessageDocument[] }>> {
    const conversations = await this.conversationModel
      .find({ business: businessId })
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .exec();
    const result: Array<
      Record<string, unknown> & { messages: MessageDocument[] }
    > = [];
    for (const conv of conversations) {
      const messages = await this.messagesService.findAll(conv._id);
      result.push({
        ...(conv.toObject() as unknown as Record<string, unknown>),
        messages,
      });
    }
    return result;
  }

  /** Get one conversation by ID with messages; throws if not found or wrong business. */
  async findOneWithMessages(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<Record<string, unknown> & { messages: MessageDocument[] }> {
    const conversation = await this.findOneByBusiness(id, businessId);
    const messages = await this.messagesService.findAll(conversation._id);
    return {
      ...(conversation.toObject() as unknown as Record<string, unknown>),
      messages,
    };
  }

  /** Send a message to a conversation (staff/customer). Updates lastMessage on conversation. */
  async sendMessage(
    conversationId: string,
    businessId: Types.ObjectId,
    dto: SendMessageDto,
  ): Promise<MessageDocument> {
    const conversation = await this.findOneByBusiness(
      conversationId,
      businessId,
    );
    const direction = dto.direction ?? 'outbound';
    const message = await this.messagesService.create(
      {
        conversation: new Types.ObjectId(conversationId),
        direction,
        sender: dto.sender,
        content: dto.content,
      },
      businessId,
    );
    await this.updateLastMessage(conversation._id, dto.content);
    return message;
  }

  /** Toggle disable_ai_agent for a conversation. Returns updated conversation. */
  async toggleDisableAiAgent(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<ConversationDocument> {
    const conversation = await this.findOneByBusiness(id, businessId);
    const next = !conversation.disable_ai_agent;
    return this.update(id, businessId, { disable_ai_agent: next });
  }

  async update(
    id: string,
    businessId: Types.ObjectId,
    updateConversationDto: UpdateConversationDto,
  ): Promise<ConversationDocument> {
    const conversation = await this.conversationModel
      .findOneAndUpdate(
        { _id: id, business: businessId },
        updateConversationDto,
        { new: true },
      )
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .exec();
    if (!conversation) {
      throw new NotFoundException(
        `Conversation with ID ${id} not found for this business.`,
      );
    }
    return conversation;
  }

  async remove(id: string, businessId: Types.ObjectId): Promise<void> {
    const result = await this.conversationModel
      .findOneAndDelete({ _id: id, business: businessId })
      .exec();
    if (!result) {
      throw new NotFoundException(
        `Conversation with ID ${id} not found for this business.`,
      );
    }
  }
}
