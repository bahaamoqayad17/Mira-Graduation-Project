import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BusinessSubscriptionDocument = BusinessSubscription & Document;

export type StripePaymentMethodCardSnapshot = {
  brand?: string;
  country?: string;
  expMonth?: number;
  expYear?: number;
  funding?: string;
  last4?: string;
};

export const BUSINESS_SUBSCRIPTION_STATUSES = [
  'pending_payment',
  'paid',
  'active',
  'trialing',
  'incomplete',
  'unpaid',
  'past_due',
  'canceled',
  'expired',
  'failed',
  'paused',
] as const;

export type BusinessSubscriptionStatus =
  (typeof BUSINESS_SUBSCRIPTION_STATUSES)[number];

export type SubscriptionStripeData = {
  customerId?: string;
  checkoutSessionId?: string;
  paymentMethodId?: string;
  paymentMethodType?: string;
  paymentMethodCard?: StripePaymentMethodCardSnapshot;
  lastPaymentIntentId?: string;
  lastPaymentStatus?: string;
  mandateId?: string;
  setupFutureUsage?: 'off_session' | 'on_session';
  autoChargeReadyAt?: Date;
  subscriptionId?: string;
  basePriceId?: string;
  setupIntentId?: string;
};

@Schema({ timestamps: true })
export class BusinessSubscription {
  @Prop({
    type: Types.ObjectId,
    ref: 'Business',
    required: true,
    index: true,
  })
  business: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Plan',
    required: false,
    index: true,
  })
  plan?: Types.ObjectId;

  @Prop({
    type: {
      code: { type: String, required: true },
      name: { type: String, required: true },
      baseAmountCents: { type: Number, required: true },
      providerSeatAmountCents: { type: Number, required: false },
      confirmedBookingUsageAmountCents: { type: Number, required: true },
      currency: { type: String, required: true },
      interval: { type: String, required: true },
    },
  })
  planSnapshot?: {
    code: string;
    name: string;
    baseAmountCents: number;
    providerSeatAmountCents?: number;
    confirmedBookingUsageAmountCents: number;
    currency: string;
    interval: string;
  };

  @Prop({
    enum: BUSINESS_SUBSCRIPTION_STATUSES,
    default: 'pending_payment',
    index: true,
  })
  status: BusinessSubscriptionStatus;

  @Prop({
    type: {
      customerId: { type: String, index: true },
      checkoutSessionId: { type: String },
      paymentMethodId: { type: String },
      paymentMethodType: { type: String },
      paymentMethodCard: {
        type: {
          brand: String,
          country: String,
          expMonth: Number,
          expYear: Number,
          funding: String,
          last4: String,
        },
      },
      lastPaymentIntentId: { type: String },
      lastPaymentStatus: { type: String },
      mandateId: { type: String },
      subscriptionId: { type: String },
      basePriceId: { type: String },
      setupIntentId: { type: String },
      setupFutureUsage: {
        type: String,
        enum: ['off_session', 'on_session'],
      },
      autoChargeReadyAt: { type: Date },
    },
  })
  stripe?: SubscriptionStripeData;

  @Prop()
  currentPeriodStart?: Date;

  @Prop()
  currentPeriodEnd?: Date;

  @Prop({ default: false })
  cancelAtPeriodEnd?: boolean;

  @Prop()
  canceledAt?: Date;

  @Prop({ type: Object })
  metadata?: Record<string, string>;
}

export const BusinessSubscriptionSchema =
  SchemaFactory.createForClass(BusinessSubscription);

BusinessSubscriptionSchema.index(
  { 'stripe.checkoutSessionId': 1 },
  { unique: true, sparse: true },
);
