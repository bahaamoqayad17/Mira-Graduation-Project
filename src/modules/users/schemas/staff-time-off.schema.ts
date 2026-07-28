import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type StaffTimeOffDocument = StaffTimeOff & Document;

@Schema({ timestamps: true })
export class StaffTimeOff {
  @Prop({ type: Types.ObjectId, ref: 'Member', required: true })
  provider: Types.ObjectId;

  @Prop({
    enum: ['vacation', 'sick', 'personal', 'other'],
    required: true,
  })
  type: string;

  @Prop({ required: true })
  startAt: Date;

  @Prop({ required: true })
  endAt: Date;

  @Prop({
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  })
  status: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  approvedBy?: Types.ObjectId;

  @Prop()
  notes?: string;
}

export const StaffTimeOffSchema = SchemaFactory.createForClass(StaffTimeOff);
