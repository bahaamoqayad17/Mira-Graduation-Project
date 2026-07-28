import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BookingDocument = Booking & Document;

@Schema({ timestamps: true })
export class Booking {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Customer', required: true })
  customer: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Member' })
  provider: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Service', required: true })
  service: Types.ObjectId;

  @Prop({ required: true })
  startAt: Date;

  @Prop({ required: true })
  endAt: Date;

  @Prop({ required: true })
  durationMins: number;

  @Prop({
    enum: [
      'pending',
      'confirmed',
      'in_progress',
      'completed',
      'cancelled',
      'no_show',
    ],
    default: 'pending',
  })
  status: string;

  @Prop({
    enum: ['sms', 'dashboard', 'walk_in', 'ai'],
    default: 'dashboard',
  })
  source: string;

  @Prop()
  notes?: string;

  @Prop()
  checkedInAt?: Date;

  @Prop()
  checkedOutAt?: Date;

  @Prop({ required: true })
  amount: number;

  @Prop({ default: 'USD' })
  currency: string;

  @Prop({
    enum: ['unpaid', 'requires_payment', 'paid', 'refunded'],
    default: 'unpaid',
  })
  paymentStatus: string;

  // Square integration fields
  @Prop()
  squareBookingId?: string;

  @Prop()
  squareSlotId?: string;

  @Prop({ enum: ['pending_push', 'in_sync', 'failed'] })
  syncStatus?: string;

  @Prop()
  lastSyncedAt?: Date;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);

// Index for efficient querying
BookingSchema.index({ business: 1, startAt: 1 });
BookingSchema.index({ business: 1, customer: 1, startAt: -1 });
BookingSchema.index({ status: 1, endAt: 1, checkedOutAt: 1 });

// Index for Square booking lookup
BookingSchema.index({ squareBookingId: 1 }, { sparse: true });
