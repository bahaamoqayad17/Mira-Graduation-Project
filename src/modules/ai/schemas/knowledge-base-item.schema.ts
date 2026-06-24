import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type KnowledgeBaseItemDocument = KnowledgeBaseItem & Document;

@Schema({ timestamps: true })
export class KnowledgeBaseItem {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({
    enum: ['faq', 'policy', 'service_info', 'custom'],
    required: true,
  })
  type: string;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  content: string;

  @Prop({ type: [String] })
  tags?: string[];

  @Prop({ default: true })
  isActive: boolean;

  createdAt?: Date;

  updatedAt?: Date;
}

export const KnowledgeBaseItemSchema =
  SchemaFactory.createForClass(KnowledgeBaseItem);

// Index for efficient querying
KnowledgeBaseItemSchema.index({ business: 1, type: 1 });
