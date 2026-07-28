import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CentralLeadDocument = CentralLead & Document;

@Schema({ timestamps: true })
export class CentralLead {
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
    enum: ['twilio_central', 'admin_dashboard'],
    default: 'twilio_central',
  })
  source: string;

  @Prop({
    enum: ['new', 'qualified', 'contacted', 'converted', 'lost'],
    default: 'new',
  })
  status: string;

  @Prop()
  businessName?: string;

  @Prop()
  businessType?: string;

  @Prop()
  city?: string;

  @Prop()
  teamSize?: number;

  @Prop()
  interest?: string;

  @Prop()
  summary?: string;

  @Prop()
  firstCapturedAt?: Date;

  @Prop()
  lastCapturedAt?: Date;
}

export const CentralLeadSchema = SchemaFactory.createForClass(CentralLead);

CentralLeadSchema.index({ source: 1, status: 1 });
CentralLeadSchema.index({ businessType: 1 });
CentralLeadSchema.index({ city: 1 });
CentralLeadSchema.index({ updatedAt: -1 });
