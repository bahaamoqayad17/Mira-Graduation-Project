import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CustomerDocument = Customer & Document;

@Schema({ timestamps: true })
export class Customer {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  mobile_number: string;

  @Prop()
  email?: string;

  @Prop({ default: false })
  vip: boolean;

  @Prop({ type: [String] })
  tags?: string[];

  @Prop({ type: [String] })
  preferences?: string[];

  /** Learned: how customer prefers to be spoken to (friendly, formal, direct). */
  @Prop()
  tone?: string;

  /** Learned: preferred time window (morning, afternoon, evening). */
  @Prop()
  preferredTimeWindow?: string;

  /** Learned: preferred service name or id. */
  @Prop()
  preferredService?: string;

  /** Learned: preferred staff name or id. */
  @Prop()
  preferredStaff?: string;

  /** Learned: preferred contact method (sms, call, email). */
  @Prop()
  preferredContactMethod?: string;

  /** Learned: communication style (brief, balanced, detailed). */
  @Prop()
  communicationStyle?: string;

  /** Learned: booking lead time preference (same_day, few_days, weekly, flexible). */
  @Prop()
  bookingLeadTime?: string;

  /** Learned: budget preference (budget, balanced, premium). */
  @Prop()
  budgetPreference?: string;

  /** Learned: preferred days of week. */
  @Prop({ type: [String] })
  preferredDays?: string[];

  /** Learned: visit goals or occasions. */
  @Prop({ type: [String] })
  visitGoals?: string[];

  /** Learned: constraints or things to avoid. */
  @Prop({ type: [String] })
  avoidNotes?: string[];

  /** Learned: short notes from interactions (e.g. "Likes short messages"). */
  @Prop({ type: [String] })
  memoryNotes?: string[];

  /** Learned: inferred goals/needs from language and behavior. */
  @Prop({ type: [String] })
  inferredNeeds?: string[];

  /** Learned: recurring problems/frictions the customer mentions. */
  @Prop({ type: [String] })
  painPoints?: string[];

  /** Learned: hesitation/blockers (price, timing, trust, etc.). */
  @Prop({ type: [String] })
  objections?: string[];

  /** Learned: what drives decisions (speed, quality, convenience, etc.). */
  @Prop({ type: [String] })
  decisionDrivers?: string[];

  /** Learned: inferred engagement intensity. */
  @Prop()
  engagementLevel?: string;

  @Prop({
    type: {
      lastServiceBooked: { type: String, required: false },
      mostFrequentService: { type: String, required: false },
      serviceFrequencyMap: { type: Object, required: false },
      preferredCategory: { type: String, required: false },
      categoryFrequencyMap: { type: Object, required: false },
      serviceConsistencyScore: { type: Number, required: false },
      categoryConsistencyScore: { type: Number, required: false },
      lastBookingStatus: { type: String, required: false },
      updatedAt: { type: Date, required: false },
    },
  })
  bookingInsights?: {
    lastServiceBooked?: string;
    mostFrequentService?: string;
    serviceFrequencyMap?: Record<string, number>;
    preferredCategory?: string;
    categoryFrequencyMap?: Record<string, number>;
    serviceConsistencyScore?: number;
    categoryConsistencyScore?: number;
    lastBookingStatus?: string;
    updatedAt?: Date;
  };

  @Prop({ default: 0 })
  feedbackCompletedBookingFlows?: number;

  @Prop()
  feedbackPromptedAt?: Date;

  @Prop()
  feedbackPromptedBookingFlowCount?: number;

  @Prop()
  feedbackPromptToken?: string;

  @Prop({
    type: {
      reachedAt: Date,
      notifiedAt: Date,
      reason: {
        type: String,
        enum: ['message_limit', 'booking_limit'],
      },
      limitValue: Number,
    },
  })
  demoLimit?: {
    reachedAt?: Date;
    notifiedAt?: Date;
    reason?: 'message_limit' | 'booking_limit';
    limitValue?: number;
  };

  @Prop()
  squareCustomerId?: string;

  @Prop()
  lastSyncedAt?: Date;

  @Prop({
    type: {
      customerId: String,
      defaultPaymentMethodId: String,
      brand: String,
      last4: String,
    },
  })
  stripe?: {
    customerId?: string;
    defaultPaymentMethodId?: string;
    brand?: string;
    last4?: string;
  };
}

export const CustomerSchema = SchemaFactory.createForClass(Customer);

// Compound unique index
CustomerSchema.index(
  { business: 1, mobile_number: 1 },
  {
    unique: true,
    partialFilterExpression: {
      mobile_number: { $exists: true, $ne: '' },
    },
  },
);

// Unique index for Square customer mapping
CustomerSchema.index(
  { business: 1, squareCustomerId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      squareCustomerId: { $exists: true, $type: 'string' },
    },
  },
);
