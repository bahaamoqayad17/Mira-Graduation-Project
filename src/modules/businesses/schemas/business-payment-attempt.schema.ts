import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BusinessPaymentAttemptDocument = BusinessPaymentAttempt & Document;

export const BUSINESS_PAYMENT_ATTEMPT_STATUSES = [
  'pending',
  'succeeded',
  'failed',
] as const;

export const BUSINESS_PAYMENT_ATTEMPT_TRIGGERS = [
  'activation',
  'manual',
  'scheduled',
  'invoice_created',
  'webhook_repair',
] as const;

export type BusinessPaymentAttemptStatus =
  (typeof BUSINESS_PAYMENT_ATTEMPT_STATUSES)[number];

export type BusinessPaymentAttemptTrigger =
  (typeof BUSINESS_PAYMENT_ATTEMPT_TRIGGERS)[number];

@Schema({ timestamps: true })
export class BusinessPaymentAttempt {
  @Prop({
    type: Types.ObjectId,
    ref: 'BusinessInvoice',
    required: true,
    index: true,
  })
  businessInvoice: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Business', required: true, index: true })
  business: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'BusinessSubscription',
    required: false,
    index: true,
  })
  subscription?: Types.ObjectId | null;

  @Prop({ required: true, default: 'stripe' })
  provider: string;

  @Prop({ required: true })
  attemptNumber: number;

  @Prop({
    enum: BUSINESS_PAYMENT_ATTEMPT_STATUSES,
    default: 'pending',
    index: true,
  })
  status: BusinessPaymentAttemptStatus;

  @Prop({
    enum: BUSINESS_PAYMENT_ATTEMPT_TRIGGERS,
    default: 'manual',
  })
  trigger: BusinessPaymentAttemptTrigger;

  @Prop({ required: true })
  amountUsd: number;

  @Prop({ required: true, default: 'USD' })
  currency: string;

  @Prop({
    type: {
      customerId: { type: String },
      paymentIntentId: { type: String },
      paymentMethodId: { type: String },
      chargeId: { type: String },
      eventId: { type: String },
    },
    required: false,
  })
  stripe?: {
    customerId?: string;
    paymentIntentId?: string;
    paymentMethodId?: string;
    chargeId?: string;
    eventId?: string;
  };

  @Prop()
  failureCode?: string;

  @Prop()
  failureMessage?: string;

  @Prop({ required: true, default: () => new Date() })
  attemptedAt: Date;

  @Prop()
  completedAt?: Date;
}

export const BusinessPaymentAttemptSchema = SchemaFactory.createForClass(
  BusinessPaymentAttempt,
);

BusinessPaymentAttemptSchema.index(
  { businessInvoice: 1, attemptNumber: 1 },
  { unique: true, name: 'business_payment_attempt_unique' },
);
BusinessPaymentAttemptSchema.index(
  { status: 1, attemptedAt: 1 },
  { name: 'business_payment_attempt_status_attempted' },
);
BusinessPaymentAttemptSchema.index(
  { business: 1, attemptedAt: -1 },
  { name: 'business_payment_attempt_business_attempted_desc' },
);
