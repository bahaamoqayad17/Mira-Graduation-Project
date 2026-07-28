import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type StaffAvailabilityDocument = StaffAvailability & Document;

const WeeklyDaySchema = {
  day: {
    type: String,
    required: true,
    enum: [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ],
  },
  enabled: { type: Boolean, default: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  breaks: [
    {
      label: String,
      startTime: String,
      endTime: String,
    },
  ],
};

@Schema({ timestamps: true })
export class StaffAvailability {
  @Prop({
    type: Types.ObjectId,
    ref: 'Member',
    required: true,
    unique: true,
  })
  provider: Types.ObjectId;

  @Prop({ type: [WeeklyDaySchema] })
  weekly: Array<{
    day: string;
    enabled: boolean;
    startTime: string;
    endTime: string;
    breaks?: Array<{
      label?: string;
      startTime?: string;
      endTime?: string;
    }>;
  }>;
}

export const StaffAvailabilitySchema =
  SchemaFactory.createForClass(StaffAvailability);
