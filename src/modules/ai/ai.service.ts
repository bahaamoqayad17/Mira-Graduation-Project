import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { ObjectId } from 'mongoose';
import {
  KnowledgeBaseItem,
  KnowledgeBaseItemDocument,
} from './schemas/knowledge-base-item.schema';
import { CreateKnowledgeBaseItemDto } from './dto/create-knowledge-base-item.dto';
import { UpdateKnowledgeBaseItemDto } from './dto/update-knowledge-base-item.dto';
import { ContextService } from './context/context.service';
import { KnowledgeVectorService } from './vector-style/knowledge-vector.service';

@Injectable()
export class AIService {
  constructor(
    @InjectModel(KnowledgeBaseItem.name)
    private knowledgeBaseItemModel: Model<KnowledgeBaseItemDocument>,
    private readonly contextService: ContextService,
    private readonly knowledgeVectorService: KnowledgeVectorService,
  ) {}

  async create(
    createDto: CreateKnowledgeBaseItemDto,
    businessId: Types.ObjectId,
  ): Promise<KnowledgeBaseItemDocument> {
    const item = new this.knowledgeBaseItemModel({
      ...createDto,
      business: businessId,
    });
    const saved = await item.save();
    await this.knowledgeVectorService.syncKnowledgeItemSafely(
      businessId,
      saved,
    );
    this.contextService.clearCache(businessId);
    return saved;
  }

  async findAll(
    businessId: Types.ObjectId,
  ): Promise<KnowledgeBaseItemDocument[]> {
    return this.knowledgeBaseItemModel
      .find({ business: businessId })
      .populate('business', 'name')
      .sort({ createdAt: -1 })
      .exec();
  }

  async toggle(
    businessId: Types.ObjectId,
    id: string,
  ): Promise<KnowledgeBaseItemDocument> {
    const item = await this.knowledgeBaseItemModel
      .findOne({ business: businessId, _id: new Types.ObjectId(id) })
      .select('isActive')
      .exec();
    if (!item) {
      throw new NotFoundException(
        `Knowledge base item with business ID ${businessId} and ID ${id} not found`,
      );
    }
    const data = await this.knowledgeBaseItemModel
      .findOneAndUpdate(
        { business: businessId, _id: new Types.ObjectId(id) },
        { isActive: !item.isActive },
        { new: true },
      )
      .populate('business', 'name')
      .exec();
    if (!data) {
      throw new NotFoundException(
        `Knowledge base item with business ID ${businessId} and ID ${id} not found`,
      );
    }
    await this.knowledgeVectorService.syncKnowledgeItemSafely(businessId, data);
    this.contextService.clearCache(businessId);
    return data;
  }

  async update(
    businessId: Types.ObjectId,
    id: string,
    updateDto: UpdateKnowledgeBaseItemDto,
  ): Promise<KnowledgeBaseItemDocument> {
    const item = await this.knowledgeBaseItemModel
      .findOneAndUpdate(
        { business: businessId, _id: new Types.ObjectId(id) },
        updateDto,
        { new: true },
      )
      .populate('business', 'name')
      .exec();
    if (!item) {
      throw new NotFoundException(
        `Knowledge base item with business ID ${businessId} and ID ${id} not found`,
      );
    }
    await this.knowledgeVectorService.syncKnowledgeItemSafely(businessId, item);
    this.contextService.clearCache(businessId);
    return item;
  }

  async remove(businessId: Types.ObjectId, id: string): Promise<void> {
    const result = await this.knowledgeBaseItemModel
      .findOneAndDelete({ business: businessId, _id: new Types.ObjectId(id) })
      .exec();
    if (!result) {
      throw new NotFoundException(
        `Knowledge base item with business ID ${businessId} and ID ${id} not found`,
      );
    }
    await this.knowledgeVectorService.deleteKnowledgeItemSafely(businessId, id);
    this.contextService.clearCache(businessId);
  }
}
