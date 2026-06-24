import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ContactDocument = Contact & Document;

@Schema({ timestamps: true })
export class Contact {
  @Prop({ required: [true, 'Please tell us your name!'] })
  name: string;

  @Prop({ required: [true, 'Please provide your email'] })
  email: string;

  @Prop({ required: [true, 'Please provide your mobile number'] })
  mobile_number: string;

  @Prop({ required: [true, 'Please provide your message'] })
  message: string;

  @Prop()
  type?: string;
}

export const ContactSchema = SchemaFactory.createForClass(Contact);
