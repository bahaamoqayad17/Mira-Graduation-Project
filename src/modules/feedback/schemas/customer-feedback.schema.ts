import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  FeedbackAttachment,
  FeedbackAttachmentSchemaDefinition,
} from './feedback-attachment.embedded';

export type CustomerFeedbackDocument = CustomerFeedback & Document;

@Schema({ timestamps: true })
export class CustomerFeedback {
  @Prop({ type: Types.ObjectId, ref: 'Business' })
  business?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Customer' })
  customer?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Conversation' })
  conversation?: Types.ObjectId;

  @Prop()
  feedbackToken?: string;

  @Prop()
  firstName?: string;

  @Prop()
  lastName?: string;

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
    enum: ['great', 'okay', 'confusing'],
    required: true,
  })
  bookingExperience: string;

  @Prop({
    enum: ['yes', 'mostly', 'no'],
  })
  understoodRequest?: string;

  @Prop({
    enum: ['yes', 'maybe', 'no'],
  })
  wouldUseAgain?: string;

  @Prop()
  likedMost?: string;

  @Prop()
  confusingOrNeedsImprovement?: string;

  @Prop()
  completedBookingFlows?: number;

  @Prop({ type: [FeedbackAttachmentSchemaDefinition], default: [] })
  attachments?: FeedbackAttachment[];
}

export const CustomerFeedbackSchema =
  SchemaFactory.createForClass(CustomerFeedback);

CustomerFeedbackSchema.index({ business: 1, createdAt: -1 });
CustomerFeedbackSchema.index({ customer: 1, createdAt: -1 });
CustomerFeedbackSchema.index({ phoneNumber: 1, createdAt: -1 });
