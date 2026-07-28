import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ConversationDocument = Conversation & Document;

export interface ConversationAIState {
  schemaVersion?: string;
  updatedAt?: Date;
  agentRuntime?: Record<string, unknown>;
}

export interface ConversationAdminReview {
  status?: 'unreviewed' | 'reviewed' | 'needs_follow_up';
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
}

export interface ConversationInternalNote {
  note: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
}

@Schema({ timestamps: true })
export class Conversation {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Customer', required: true })
  customer: Types.ObjectId;

  @Prop({
    enum: ['sms', 'dashboard', 'whatsapp'],
    default: 'sms',
  })
  channel: string;

  @Prop({
    enum: ['active', 'resolved', 'archived'],
    default: 'active',
  })
  status: string;

  @Prop()
  lastMessageAt?: Date;

  @Prop()
  lastMessagePreview?: string;

  @Prop({ default: false })
  disable_ai_agent: boolean;

  @Prop({
    type: {
      schemaVersion: { type: String, required: false },
      updatedAt: { type: Date, required: false },
      agentRuntime: {
        type: Object,
        required: false,
      },
    },
    required: false,
  })
  aiState?: ConversationAIState;

  @Prop({
    type: {
      status: {
        type: String,
        enum: ['unreviewed', 'reviewed', 'needs_follow_up'],
        default: 'unreviewed',
      },
      reviewedBy: { type: Types.ObjectId, ref: 'User' },
      reviewedAt: Date,
    },
    required: false,
  })
  adminReview?: ConversationAdminReview;

  @Prop({
    type: [
      {
        note: { type: String, required: true },
        createdBy: { type: Types.ObjectId, ref: 'User' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    default: [],
  })
  internalNotes?: ConversationInternalNote[];
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);

// Compound unique index
ConversationSchema.index({ business: 1, customer: 1 }, { unique: true });
