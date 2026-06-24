import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  FeedbackAttachment,
  FeedbackAttachmentSchemaDefinition,
} from './feedback-attachment.embedded';

export type ProviderFeedbackDocument = ProviderFeedback & Document;

@Schema({ timestamps: true })
export class ProviderFeedback {
  @Prop({ type: Types.ObjectId, ref: 'Business' })
  business?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  providerUser?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Member' })
  providerMember?: Types.ObjectId;

  @Prop()
  feedbackToken?: string;

  @Prop()
  firstName?: string;

  @Prop()
  lastName?: string;

  @Prop()
  shopName?: string;

  @Prop()
  instagram?: string;

  @Prop()
  city?: string;

  @Prop()
  phoneNumber?: string;

  @Prop()
  email?: string;

  @Prop({
    enum: [
      'mira_followup',
      'qr_code',
      'manual_link',
      'public_link',
      'dashboard',
    ],
    default: 'public_link',
  })
  source: string;

  @Prop({
    enum: [
      'definitely_use',
      'like_needs_small_improvements',
      'interested_not_convinced',
      'unsure',
      'would_not_use',
    ],
    required: true,
  })
  likelihoodOfUse: string;

  @Prop({ enum: ['yes', 'maybe', 'no'] })
  savesTime?: string;

  @Prop({ enum: ['yes', 'mostly', 'sometimes_confusing'] })
  miraClarity?: string;

  @Prop({ enum: ['yes', 'mostly', 'no'] })
  bookingAccuracy?: string;

  @Prop({ enum: ['yes', 'maybe', 'no'] })
  wouldPay?: string;

  @Prop()
  likedMost?: string;

  @Prop()
  confusingOrNeedsImprovement?: string;

  @Prop()
  oneThingForYes?: string;

  @Prop()
  completedBookingFlows?: number;

  @Prop({ type: [FeedbackAttachmentSchemaDefinition], default: [] })
  attachments?: FeedbackAttachment[];
}

export const ProviderFeedbackSchema =
  SchemaFactory.createForClass(ProviderFeedback);

ProviderFeedbackSchema.index({ business: 1, createdAt: -1 });
ProviderFeedbackSchema.index({ business: 1, providerUser: 1, createdAt: -1 });
ProviderFeedbackSchema.index({
  business: 1,
  providerMember: 1,
  createdAt: -1,
});
ProviderFeedbackSchema.index({ phoneNumber: 1, createdAt: -1 });
ProviderFeedbackSchema.index({ shopName: 1, createdAt: -1 });
