import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CustomerNoteDocument = CustomerNote & Document;

@Schema({ timestamps: true })
export class CustomerNote {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Customer', required: true })
  customer: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  authorUser: Types.ObjectId;

  @Prop({
    enum: ['preference', 'context', 'feedback', 'internal'],
    required: true,
  })
  type: string;

  @Prop({ required: true })
  content: string;

  @Prop({
    enum: ['owner', 'staff', 'provider'],
    default: 'staff',
  })
  visibility: string;
}

export const CustomerNoteSchema = SchemaFactory.createForClass(CustomerNote);
