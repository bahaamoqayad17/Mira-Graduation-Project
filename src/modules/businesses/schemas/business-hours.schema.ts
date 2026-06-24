import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BusinessHoursDocument = BusinessHours & Document;

const WeeklyDaySchema = {
  day: { type: Number, required: true, min: 0, max: 6 }, // 0 = Sunday, 6 = Saturday
  enabled: { type: Boolean, default: true },
  open: { type: String, required: true }, // "09:00"
  close: { type: String, required: true }, // "17:00"
  breaks: [
    {
      label: String,
      start: String,
      end: String,
    },
  ],
};

@Schema({ timestamps: { createdAt: false, updatedAt: true } })
export class BusinessHours {
  @Prop({
    type: Types.ObjectId,
    ref: 'Business',
    required: true,
    unique: true,
  })
  business: Types.ObjectId;

  @Prop({ type: [WeeklyDaySchema] })
  weekly: Array<{
    day: number;
    enabled: boolean;
    open: string;
    close: string;
    breaks?: Array<{
      label?: string;
      start?: string;
      end?: string;
    }>;
  }>;
}

export const BusinessHoursSchema = SchemaFactory.createForClass(BusinessHours);
