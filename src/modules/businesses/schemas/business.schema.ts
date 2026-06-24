import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BusinessDocument = Business & Document;

@Schema({ timestamps: true })
export class Business {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  owner: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  email: string;

  @Prop({ required: true })
  mobile_number: string;

  @Prop()
  description?: string;

  @Prop()
  logoUrl?: string;

  @Prop({
    type: {
      street: String,
      city: String,
      state: String,
      zip: String,
      country: String,
    },
  })
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  @Prop()
  business_type: string;

  @Prop({ default: 'America/New_York' })
  timezone: string;

  @Prop({ default: 'USD' })
  currency: string;

  @Prop({
    enum: ['setup', 'active', 'paused', 'suspended', 'churned'],
    default: 'active',
  })
  status: string;

  @Prop({ type: Types.ObjectId, ref: 'Plan' })
  activePlan?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'BusinessSubscription' })
  activeSubscription?: Types.ObjectId;

  @Prop({ default: false })
  isActive: boolean;

  @Prop()
  website?: string;

  @Prop({ type: [String], default: [] })
  social_media_urls?: string[];

  @Prop({ default: false })
  isDemo?: boolean;

  @Prop({
    type: {
      type: String,
      maxConfirmedBookingsPerCustomer: Number,
      maxActiveBookingsPerCustomer: Number,
      maxConversationsPerCustomerPerMonth: Number,
      maxMessagesPerCustomer: Number,
      maxMessagesPerCustomerPerMonth: Number,
    },
  })
  demoConfig?: {
    type?: string;
    maxConfirmedBookingsPerCustomer?: number;
    maxActiveBookingsPerCustomer?: number;
    maxConversationsPerCustomerPerMonth?: number;
    maxMessagesPerCustomer?: number;
    maxMessagesPerCustomerPerMonth?: number;
  };

  @Prop({
    type: {
      source: String,
      ownerRole: String,
      availabilityPreset: String,
      preferences: [String],
      setupStatus: {
        businessCreated: { type: Boolean, default: false },
        availabilityConfigured: { type: Boolean, default: false },
        aiSettingsCreated: { type: Boolean, default: false },
        billingMethodSaved: { type: Boolean, default: false },
        billingConsentAccepted: { type: Boolean, default: false },
        miraStandardAccepted: { type: Boolean, default: false },
        activated: { type: Boolean, default: false },
      },
      activatedAt: Date,
    },
  })
  onboarding?: {
    source?: string;
    ownerRole?: string;
    availabilityPreset?: string;
    preferences?: string[];
    setupStatus?: {
      businessCreated?: boolean;
      availabilityConfigured?: boolean;
      aiSettingsCreated?: boolean;
      billingMethodSaved?: boolean;
      billingConsentAccepted?: boolean;
      miraStandardAccepted?: boolean;
      activated?: boolean;
    };
    activatedAt?: Date;
  };

  @Prop({
    type: {
      stripeCustomerId: String,
      defaultPaymentMethodId: String,
      paymentMethodCard: {
        brand: String,
        last4: String,
        expMonth: Number,
        expYear: Number,
        country: String,
        funding: String,
      },
      setupIntentId: String,
      setupIntentStatus: String,
      billingAcknowledgedAt: Date,
      billingTermsVersion: String,
      autoChargeReadyAt: Date,
    },
  })
  billing?: {
    stripeCustomerId?: string;
    defaultPaymentMethodId?: string;
    paymentMethodCard?: {
      brand?: string;
      last4?: string;
      expMonth?: number;
      expYear?: number;
      country?: string;
      funding?: string;
    };
    setupIntentId?: string;
    setupIntentStatus?: string;
    billingAcknowledgedAt?: Date;
    billingTermsVersion?: string;
    autoChargeReadyAt?: Date;
  };

  @Prop({
    type: {
      acceptedAt: Date,
      version: String,
    },
  })
  miraStandard?: {
    acceptedAt?: Date;
    version?: string;
  };

  @Prop({
    enum: ['pending_setup', 'active', 'paused', 'inactive', 'degraded'],
    default: 'active',
  })
  miraStatus?: string;

  @Prop({
    type: {
      sid: String,
      authToken: String,
      mobileNumber: { type: String },
      messagingServiceSid: String,
      provisionStatus: {
        type: String,
        enum: ['pending', 'provisioning', 'ready', 'failed'],
        default: 'pending',
      },
      provisionError: String,
    },
  })
  twilio?: {
    sid?: string;
    authToken?: string;
    mobileNumber?: string;
    messagingServiceSid?: string;
    provisionStatus?: 'pending' | 'provisioning' | 'ready' | 'failed';
    provisionError?: string;
  };

  @Prop()
  stripeConnectAccountId?: string;

  @Prop({
    required: true,
    default: 'native',
    enum: ['native', 'square'],
  })
  calendar_provider?: string;

  @Prop({
    type: {
      id: String,
      client: String,
      access_token: String,
      refresh_token: String,
      expires_at: Date,
      merchant_id: String,
      location_id: String,
      environment: String,
    },
  })
  square?: {
    id?: string;
    client?: string;
    access_token?: string;
    refresh_token?: string;
    expires_at?: Date;
    merchant_id?: string;
    location_id?: string;
    environment?: string;
  };
}

export const BusinessSchema = SchemaFactory.createForClass(Business);

BusinessSchema.index({ 'square.merchant_id': 1 }, { sparse: true });
BusinessSchema.index({ 'twilio.mobileNumber': 1 }, { sparse: true });
