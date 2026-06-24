import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PaymentDocument = Payment & Document;

@Schema({ timestamps: true })
export class Payment {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Booking',
    required: true,
    unique: true,
  })
  booking: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Customer', required: true })
  customer: Types.ObjectId;

  @Prop({ required: true })
  amount: number;

  @Prop({ default: 'USD' })
  currency: string;

  @Prop({
    enum: ['pending', 'succeeded', 'failed', 'refunded'],
    default: 'pending',
  })
  status: string;

  @Prop({
    type: {
      paymentIntentId: String,
      checkoutSessionId: String,
      customerId: String,
      paymentMethodId: String,
      receiptUrl: String,
    },
  })
  stripe?: {
    paymentIntentId?: string;
    checkoutSessionId?: string;
    customerId?: string;
    paymentMethodId?: string;
    receiptUrl?: string;
  };

  @Prop()
  refundReason?: string;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);
