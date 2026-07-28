import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BusinessBillingUsageEventDocument = BusinessBillingUsageEvent &
  Document;

@Schema({ timestamps: true })
export class BusinessBillingUsageEvent {
  @Prop({
    type: Types.ObjectId,
    ref: 'Business',
    required: true,
    index: true,
  })
  business: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'BusinessSubscription',
    required: false,
    index: true,
  })
  subscription?: Types.ObjectId | null;

  @Prop({
    type: Types.ObjectId,
    ref: 'Booking',
    required: true,
    unique: true,
    index: true,
  })
  booking: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Customer',
    required: true,
  })
  customer: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Member',
    required: false,
    index: true,
  })
  provider?: Types.ObjectId | null;

  @Prop({ type: String, required: false })
  providerNameSnapshot?: string | null;

  @Prop({
    type: Types.ObjectId,
    ref: 'Service',
    required: true,
  })
  service: Types.ObjectId;

  @Prop({ type: String, required: false })
  serviceNameSnapshot?: string | null;

  @Prop({ required: true })
  amount: number;

  @Prop({ default: 'USD' })
  currency: string;

  @Prop({ required: true })
  source: string;

  @Prop({ default: 'booking_created' })
  usageType: string;

  @Prop({ default: true, index: true })
  billable: boolean;

  @Prop({ required: true, index: true })
  occurredAt: Date;

  @Prop({ type: Date, required: false })
  bookingStartAt?: Date;

  @Prop({ type: Date, required: false })
  bookingEndAt?: Date;

  @Prop({ type: Date, required: false, index: true })
  subscriptionPeriodStart?: Date | null;

  @Prop({ type: Date, required: false, index: true })
  subscriptionPeriodEnd?: Date | null;
}

export const BusinessBillingUsageEventSchema = SchemaFactory.createForClass(
  BusinessBillingUsageEvent,
);

BusinessBillingUsageEventSchema.index(
  { business: 1, occurredAt: 1, provider: 1 },
  { name: 'billing_usage_business_occurred_provider' },
);
BusinessBillingUsageEventSchema.index(
  { subscription: 1, subscriptionPeriodStart: 1, subscriptionPeriodEnd: 1 },
  { name: 'billing_usage_subscription_period' },
);
