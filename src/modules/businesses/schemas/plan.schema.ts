import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PlanDocument = Plan & Document;

@Schema({ timestamps: true })
export class Plan {
  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  })
  code: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop()
  description?: string;

  @Prop({ type: [String], default: [] })
  features?: string[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: 'usd' })
  currency: string;

  @Prop({ min: 0, default: 0 })
  amountCents: number;

  @Prop({
    enum: ['day', 'week', 'month', 'year'],
    default: 'month',
  })
  interval: 'day' | 'week' | 'month' | 'year';

  @Prop({ default: 1 })
  intervalCount: number;

  @Prop({ default: 0 })
  sortOrder: number;
}

export const PlanSchema = SchemaFactory.createForClass(Plan);
