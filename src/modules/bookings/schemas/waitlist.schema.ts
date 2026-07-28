import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type WaitlistDocument = Waitlist & Document;

@Schema({ timestamps: true })
export class Waitlist {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Customer', required: true })
  customer: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Service', required: true })
  service: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Member' })
  provider?: Types.ObjectId;

  @Prop()
  preferredDate?: Date;

  @Prop()
  note?: string;

  @Prop({ default: 0 })
  order: number;

  @Prop({ type: [String] })
  preferredTimeRanges?: string[];

  @Prop({
    enum: ['waiting', 'notified', 'booked', 'expired'],
    default: 'waiting',
  })
  status: string;
}

export const WaitlistSchema = SchemaFactory.createForClass(Waitlist);
WaitlistSchema.index({ business: 1, order: 1 });
