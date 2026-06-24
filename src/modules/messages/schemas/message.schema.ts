import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type MessageDocument = Message & Document;

export type MessageAiUsageStatus = 'success' | 'failed' | 'partial';
export type MessageAiUsageCallStatus = 'success' | 'failed' | 'skipped';

export type MessageAiUsageCall = {
  agent?: string;
  phase?: string;
  provider?: string;
  model?: string;
  startedAt?: Date;
  finishedAt?: Date;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  estimatedCostUsd?: number;
  durationMs?: number;
  finishReason?: string;
  status?: MessageAiUsageCallStatus;
  error?: string;
};

export type MessageAiUsageTool = {
  name?: string;
  success?: boolean;
};

export type MessageAiUsage = {
  status?: MessageAiUsageStatus;
  triggeredByMessage?: Types.ObjectId;
  startedAt?: Date;
  finishedAt?: Date;
  durationMs?: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  estimatedCostUsd?: number;
  modelCallCount?: number;
  toolCallCount?: number;
  toolNames?: string[];
  calls?: MessageAiUsageCall[];
  tools?: MessageAiUsageTool[];
  pricing?: {
    currency?: string;
    source?: string;
    calculatedAt?: Date;
  };
};

@Schema({ timestamps: true })
export class Message {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Conversation', required: true })
  conversation: Types.ObjectId;

  @Prop({
    enum: ['inbound', 'outbound'],
    required: true,
  })
  direction: string;

  @Prop({
    type: {
      kind: {
        type: String,
        enum: ['customer', 'user', 'ai', 'system'],
        required: false,
      },
      ref: {
        type: Types.ObjectId,
        required: false,
      },
      label: {
        type: String,
        required: false,
      },
    },
  })
  sender?: {
    kind?: string;
    ref?: Types.ObjectId;
    label?: string;
  };

  @Prop({ required: true })
  content: string;

  @Prop({
    type: {
      responseKey: { type: String, required: false },
      intent: { type: String, required: false },
      responseKind: { type: String, required: false },
      pathTier: { type: String, required: false },
      humanizationMode: { type: String, required: false },
    },
    required: false,
  })
  meta?: {
    responseKey?: string;
    intent?: string;
    responseKind?: string;
    pathTier?: string;
    humanizationMode?: string;
  };

  @Prop({
    type: {
      status: {
        type: String,
        enum: ['success', 'failed', 'partial'],
        default: 'success',
      },
      triggeredByMessage: { type: Types.ObjectId, ref: 'Message' },
      startedAt: Date,
      finishedAt: Date,
      durationMs: Number,
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
      estimatedCostUsd: { type: Number, default: 0 },
      modelCallCount: { type: Number, default: 0 },
      toolCallCount: { type: Number, default: 0 },
      toolNames: { type: [String], default: [] },
      calls: {
        type: [
          {
            agent: String,
            phase: String,
            provider: String,
            model: String,
            startedAt: Date,
            finishedAt: Date,
            promptTokens: { type: Number, default: 0 },
            completionTokens: { type: Number, default: 0 },
            totalTokens: { type: Number, default: 0 },
            estimatedCostUsd: { type: Number, default: 0 },
            durationMs: Number,
            finishReason: String,
            status: {
              type: String,
              enum: ['success', 'failed', 'skipped'],
              default: 'success',
            },
            error: String,
          },
        ],
        default: [],
      },
      tools: {
        type: [
          {
            name: String,
            success: Boolean,
          },
        ],
        default: [],
      },
      pricing: {
        currency: { type: String, default: 'USD' },
        source: String,
        calculatedAt: Date,
      },
    },
    required: false,
  })
  aiUsage?: MessageAiUsage;

  @Prop({
    type: {
      messageSid: String,
      status: String,
      cost: Number,
    },
  })
  twilio?: {
    messageSid?: string;
    status?: string;
    cost?: number;
  };
}

export const MessageSchema = SchemaFactory.createForClass(Message);

// Index for efficient querying
MessageSchema.index({ conversation: 1, createdAt: 1 });
