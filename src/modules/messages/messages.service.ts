import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Message, MessageDocument } from './schemas/message.schema';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';

@Injectable()
export class MessagesService {
  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
  ) {}

  async create(
    createMessageDto: CreateMessageDto,
    businessId: Types.ObjectId,
  ): Promise<MessageDocument> {
    const message = new this.messageModel({
      ...createMessageDto,
      business: businessId,
    });
    return message.save();
  }

  async findAll(conversationId?: Types.ObjectId): Promise<MessageDocument[]> {
    const query = conversationId ? { conversation: conversationId } : {};
    return this.messageModel
      .find(query)
      .populate('conversation', 'customer status')
      .sort({ createdAt: 1 })
      .exec();
  }

  async findLastMessages(
    conversationId?: Types.ObjectId,
    limit = 10,
  ): Promise<MessageDocument[]> {
    const query = conversationId ? { conversation: conversationId } : {};
    const rows = await this.messageModel
      .find(query)
      .populate('conversation', 'customer status')
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
    return rows.reverse();
  }

  async findRecentByConversation(
    conversationId: Types.ObjectId,
    limit = 10,
  ): Promise<MessageDocument[]> {
    const rows = await this.messageModel
      .find({ conversation: conversationId })
      .populate('conversation', 'customer status')
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
    return rows.reverse();
  }

  async findOne(id: string): Promise<MessageDocument> {
    const message = await this.messageModel
      .findById(id)
      .populate('conversation', 'customer status')
      .exec();
    if (!message) {
      throw new NotFoundException(`Message with ID ${id} not found`);
    }
    return message;
  }

  async update(
    id: string,
    updateMessageDto: UpdateMessageDto,
  ): Promise<MessageDocument> {
    const message = await this.messageModel
      .findByIdAndUpdate(id, updateMessageDto, { new: true })
      .populate('conversation', 'customer status')
      .exec();
    if (!message) {
      throw new NotFoundException(`Message with ID ${id} not found`);
    }
    return message;
  }

  async remove(id: string): Promise<void> {
    const result = await this.messageModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`Message with ID ${id} not found`);
    }
  }

  /**
   * Delete all messages for a conversation. Used for "clear messages" and by both SMS and frontend flows.
   */
  async deleteByConversation(conversationId: Types.ObjectId): Promise<number> {
    const result = await this.messageModel
      .deleteMany({ conversation: conversationId })
      .exec();
    return result.deletedCount ?? 0;
  }

  async getConversationCostSummary(conversationId: Types.ObjectId): Promise<{
    conversationId: string;
    messageCount: number;
    aiUsd: number;
    twilioUsd: number;
    totalUsd: number;
  }> {
    const [summary] = await this.messageModel.aggregate([
      { $match: { conversation: conversationId } },
      {
        $group: {
          _id: '$conversation',
          messageCount: { $sum: 1 },
          aiUsd: { $sum: { $ifNull: ['$cost.aiUsd', 0] } },
          twilioUsd: { $sum: { $ifNull: ['$cost.twilioUsd', 0] } },
          totalUsd: { $sum: { $ifNull: ['$cost.totalUsd', 0] } },
        },
      },
    ]);

    return {
      conversationId: conversationId.toString(),
      messageCount: Number(summary?.messageCount ?? 0),
      aiUsd: Number(summary?.aiUsd ?? 0),
      twilioUsd: Number(summary?.twilioUsd ?? 0),
      totalUsd: Number(summary?.totalUsd ?? 0),
    };
  }
}
