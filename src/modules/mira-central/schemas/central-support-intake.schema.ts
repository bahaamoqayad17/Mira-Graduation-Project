import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CentralSupportIntakeDocument = CentralSupportIntake & Document;

@Schema({ timestamps: true })
export class CentralSupportIntake {
  @Prop({
    type: Types.ObjectId,
    ref: 'CentralConversation',
    required: true,
    unique: true,
  })
  conversation: Types.ObjectId;

  @Prop()
  phoneNumber?: string;

  @Prop()
  displayName?: string;

  @Prop({
    enum: ['support', 'provider_help'],
    required: true,
  })
  flow: string;

  @Prop({
    enum: ['twilio_central', 'admin_dashboard'],
    default: 'twilio_central',
  })
  source: string;

  @Prop({
    enum: ['open', 'triaged', 'resolved', 'closed'],
    default: 'open',
  })
  status: string;

  @Prop()
  accountType?: string;

  @Prop()
  issueType?: string;

  @Prop()
  issueSummary?: string;

  @Prop()
  urgency?: string;

  @Prop()
  businessName?: string;

  @Prop()
  providerTopic?: string;

  @Prop()
  summary?: string;

  @Prop()
  firstCapturedAt?: Date;

  @Prop()
  lastCapturedAt?: Date;
}

export const CentralSupportIntakeSchema =
  SchemaFactory.createForClass(CentralSupportIntake);

CentralSupportIntakeSchema.index({ source: 1, status: 1 });
CentralSupportIntakeSchema.index({ flow: 1, status: 1 });
CentralSupportIntakeSchema.index({ accountType: 1, issueType: 1 });
CentralSupportIntakeSchema.index({ updatedAt: -1 });
