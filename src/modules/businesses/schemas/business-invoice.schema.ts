import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BusinessInvoiceDocument = BusinessInvoice & Document;

export const BUSINESS_INVOICE_TYPES = ['activation', 'recurring'] as const;

export type BusinessInvoiceType = (typeof BUSINESS_INVOICE_TYPES)[number];

export const BUSINESS_INVOICE_STATUSES = [
  'draft',
  'finalized',
  'payment_pending',
  'paid',
  'payment_failed',
  'void',
  'credited',
] as const;

export type BusinessInvoiceStatus = (typeof BUSINESS_INVOICE_STATUSES)[number];

@Schema({ timestamps: true })
export class BusinessInvoice {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true, index: true })
  business: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'BusinessSubscription',
    required: false,
    index: true,
  })
  subscription?: Types.ObjectId | null;

  @Prop({
    enum: BUSINESS_INVOICE_TYPES,
    default: 'recurring',
    index: true,
  })
  invoiceType: BusinessInvoiceType;

  @Prop({ required: true, index: true })
  periodStart: Date;

  @Prop({ required: true, index: true })
  periodEnd: Date;

  @Prop({ type: Date, required: false, index: true })
  servicePeriodStart?: Date | null;

  @Prop({ type: Date, required: false, index: true })
  servicePeriodEnd?: Date | null;

  @Prop({ type: Date, required: false, index: true })
  usagePeriodStart?: Date | null;

  @Prop({ type: Date, required: false, index: true })
  usagePeriodEnd?: Date | null;

  @Prop({ required: true, index: true })
  billingMonthKey: string;

  @Prop({ required: true, default: 'USD' })
  currency: string;

  @Prop({
    type: {
      billableProvidersCount: { type: Number, required: true },
      providerSeatAmountUsd: { type: Number, required: true },
      providerSeatChargeUsd: { type: Number, required: true },
      countedMemberIds: { type: [String], default: [] },
    },
    required: true,
  })
  seatSnapshot: {
    billableProvidersCount: number;
    providerSeatAmountUsd: number;
    providerSeatChargeUsd: number;
    countedMemberIds: string[];
  };

  @Prop({
    type: {
      billableBookingsCount: { type: Number, required: true },
      usageAmountPerBookingUsd: { type: Number, required: true },
      usageAmountUsd: { type: Number, required: true },
      countedUsageEventIds: { type: [String], default: [] },
    },
    required: true,
  })
  usageSnapshot: {
    billableBookingsCount: number;
    usageAmountPerBookingUsd: number;
    usageAmountUsd: number;
    countedUsageEventIds: string[];
  };

  @Prop({
    type: {
      baseChargeUsd: { type: Number, required: true, default: 0 },
      providerSeatChargeUsd: { type: Number, required: true, default: 0 },
      usageChargeUsd: { type: Number, required: true, default: 0 },
      subtotalUsd: { type: Number, required: true },
      discountUsd: { type: Number, required: false },
      taxUsd: { type: Number, required: false },
      totalUsd: { type: Number, required: true },
    },
    required: true,
  })
  totals: {
    baseChargeUsd: number;
    providerSeatChargeUsd: number;
    usageChargeUsd: number;
    subtotalUsd: number;
    discountUsd?: number;
    taxUsd?: number;
    totalUsd: number;
  };

  @Prop({
    enum: BUSINESS_INVOICE_STATUSES,
    default: 'draft',
    index: true,
  })
  status: BusinessInvoiceStatus;

  @Prop({ required: true, index: true })
  dueAt: Date;

  @Prop()
  finalizedAt?: Date;

  @Prop()
  paidAt?: Date;

  @Prop({
    type: {
      customerId: { type: String },
      paymentIntentId: { type: String },
      paymentMethodId: { type: String },
      latestEventId: { type: String },
    },
  })
  stripe?: {
    customerId?: string;
    paymentIntentId?: string;
    paymentMethodId?: string;
    latestEventId?: string;
  };

  @Prop({
    type: {
      attemptedAt: { type: Date },
      failedAt: { type: Date },
      lastFailureCode: { type: String },
      lastFailureMessage: { type: String },
      retryCount: { type: Number, default: 0 },
      nextRetryAt: { type: Date },
    },
    required: false,
  })
  payment?: {
    attemptedAt?: Date;
    failedAt?: Date;
    lastFailureCode?: string;
    lastFailureMessage?: string;
    retryCount: number;
    nextRetryAt?: Date;
  };

  @Prop({
    type: {
      billableProvidersCount: { type: Number, required: true },
      billableBookingsCount: { type: Number, required: true },
      providerSeatAmountUsd: { type: Number, required: true },
      bookingUsageAmountUsd: { type: Number, required: true },
      baseChargeUsd: { type: Number, required: true, default: 0 },
      providerSeatChargeUsd: { type: Number, required: true },
      usageChargeUsd: { type: Number, required: true },
      totalUsd: { type: Number, required: true },
    },
    required: true,
  })
  summary: {
    billableProvidersCount: number;
    billableBookingsCount: number;
    providerSeatAmountUsd: number;
    bookingUsageAmountUsd: number;
    baseChargeUsd: number;
    providerSeatChargeUsd: number;
    usageChargeUsd: number;
    totalUsd: number;
  };

  @Prop({
    type: [
      {
        memberId: { type: String, required: false },
        providerName: { type: String, required: true },
        billableBookings: { type: Number, required: true },
        seatChargeUsd: { type: Number, required: true },
        usageChargeUsd: { type: Number, required: true },
        totalAmountUsd: { type: Number, required: true },
      },
    ],
    default: [],
  })
  providerBreakdown: Array<{
    memberId?: string | null;
    providerName: string;
    billableBookings: number;
    seatChargeUsd: number;
    usageChargeUsd: number;
    totalAmountUsd: number;
  }>;

  @Prop({
    type: {
      paymentLinkUrl: { type: String },
      paymentLinkExpiresAt: { type: Date },
      lastSentAt: { type: Date },
      smsReminderSentAt: { type: Date },
      smsReminderCount: { type: Number, default: 0 },
    },
    required: false,
  })
  manualPayment?: {
    paymentLinkUrl?: string;
    paymentLinkExpiresAt?: Date;
    lastSentAt?: Date;
    smsReminderSentAt?: Date;
    smsReminderCount?: number;
  };

  @Prop({ type: Object })
  metadata?: Record<string, string>;
}

export const BusinessInvoiceSchema =
  SchemaFactory.createForClass(BusinessInvoice);

BusinessInvoiceSchema.index(
  { business: 1, billingMonthKey: 1 },
  { unique: true, name: 'business_invoice_month_unique' },
);
BusinessInvoiceSchema.index(
  { subscription: 1, periodStart: 1, periodEnd: 1 },
  { unique: true, sparse: true, name: 'subscription_invoice_period_unique' },
);
BusinessInvoiceSchema.index(
  { status: 1, dueAt: 1, 'payment.nextRetryAt': 1 },
  { name: 'business_invoice_status_due_retry' },
);
