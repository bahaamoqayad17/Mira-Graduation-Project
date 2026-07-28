import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CentralConversationDocument = CentralConversation & Document;

export type CentralFlow =
  | 'guest_marketplace'
  | 'business_setup'
  | 'support'
  | 'provider_help'
  | 'unknown';

export interface CentralConversationAIState {
  currentFlow?: CentralFlow;
  currentAgent?: string;
  userType?: string;
  accountType?: string;
  conversationStage?: string;
  lastIntent?: string;
  confidence?: number;
  collectedSlots?: Record<string, unknown>;
  missingSlots?: string[];
  supportStatus?: string;
  selectedBusinessId?: string;
  selectedProviderId?: string;
  targetBusinessName?: string;
  targetProviderName?: string;
  candidateBusinessIds?: string[];
  candidateProviderIds?: string[];
}

@Schema({ timestamps: true })
export class CentralConversation {
  @Prop()
  phoneNumber?: string;

  @Prop()
  displayName?: string;

  @Prop({
    enum: ['sms', 'admin_test'],
    default: 'sms',
  })
  channel: string;

  @Prop({
    enum: ['active', 'resolved', 'archived'],
    default: 'active',
  })
  status: string;

  @Prop({
    enum: [
      'guest_marketplace',
      'business_setup',
      'support',
      'provider_help',
      'unknown',
    ],
    default: 'unknown',
  })
  flow: CentralFlow;

  @Prop()
  currentAgent?: string;

  @Prop({
    enum: ['twilio_central', 'admin_dashboard'],
    default: 'twilio_central',
  })
  source: string;

  @Prop({ type: Types.ObjectId, ref: 'Business' })
  selectedBusinessId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId })
  selectedProviderId?: Types.ObjectId;

  @Prop()
  locationContext?: string;

  @Prop()
  lastMessageAt?: Date;

  @Prop()
  lastMessagePreview?: string;

  @Prop({
    type: {
      currentFlow: {
        type: String,
        enum: [
          'guest_marketplace',
          'business_setup',
          'support',
          'provider_help',
          'unknown',
        ],
      },
      currentAgent: String,
      userType: String,
      accountType: String,
      conversationStage: String,
      lastIntent: String,
      confidence: Number,
      collectedSlots: { type: Object, default: {} },
      missingSlots: { type: [String], default: [] },
      supportStatus: String,
      selectedBusinessId: String,
      selectedProviderId: String,
      targetBusinessName: String,
      targetProviderName: String,
      candidateBusinessIds: { type: [String], default: [] },
      candidateProviderIds: { type: [String], default: [] },
    },
    default: {},
  })
  aiState?: CentralConversationAIState;

  @Prop()
  resolution?: string;
}

export const CentralConversationSchema =
  SchemaFactory.createForClass(CentralConversation);

CentralConversationSchema.index({ phoneNumber: 1 });
CentralConversationSchema.index({ status: 1 });
CentralConversationSchema.index({ flow: 1 });
CentralConversationSchema.index({ channel: 1 });
CentralConversationSchema.index({ lastMessageAt: -1 });
