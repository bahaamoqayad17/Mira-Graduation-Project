import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BusinessChannelDocument = BusinessChannel & Document;

@Schema({ timestamps: true })
export class BusinessChannel {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({
    enum: ['sms'],
    default: 'sms',
  })
  type: string;

  @Prop({
    enum: ['twilio'],
    default: 'twilio',
  })
  provider: string;

  @Prop({ required: true }) // E.164 format
  phoneNumber: string;

  @Prop()
  providerSid?: string;

  @Prop()
  webhookSecret?: string;

  @Prop({
    enum: ['active', 'disabled'],
    default: 'active',
  })
  status: string;
}

export const BusinessChannelSchema =
  SchemaFactory.createForClass(BusinessChannel);

// Index on phoneNumber
BusinessChannelSchema.index({ phoneNumber: 1 }, { unique: true });
