import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CentralHandoffDocument = CentralHandoff & Document;

@Schema({ timestamps: true })
export class CentralHandoff {
  @Prop({
    type: Types.ObjectId,
    ref: 'CentralConversation',
    required: true,
    unique: true,
  })
  conversation: Types.ObjectId;

  @Prop({
    enum: [
      'guest_marketplace',
      'business_setup',
      'support',
      'provider_help',
      'unknown',
    ],
    required: true,
  })
  flow: string;

  @Prop({
    enum: ['twilio_central', 'admin_dashboard'],
    default: 'twilio_central',
  })
  source: string;

  @Prop({
    enum: [
      'business_mira_guest_flow',
      'sales_demo',
      'sales_follow_up',
      'support_ops',
    ],
    required: true,
  })
  handoffTarget: string;

  @Prop({
    enum: ['ready', 'completed', 'cancelled'],
    default: 'ready',
  })
  status: string;

  @Prop({ type: Types.ObjectId, ref: 'Business' })
  targetBusinessId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId })
  targetProviderId?: Types.ObjectId;

  @Prop({ type: Object, default: {} })
  context?: Record<string, unknown>;

  @Prop()
  firstPreparedAt?: Date;

  @Prop()
  lastPreparedAt?: Date;
}

export const CentralHandoffSchema =
  SchemaFactory.createForClass(CentralHandoff);

CentralHandoffSchema.index({ source: 1, flow: 1, status: 1 });
CentralHandoffSchema.index({ handoffTarget: 1, status: 1 });
CentralHandoffSchema.index({ targetBusinessId: 1 });
CentralHandoffSchema.index({ updatedAt: -1 });
