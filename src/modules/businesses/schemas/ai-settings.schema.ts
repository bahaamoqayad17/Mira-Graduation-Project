import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AISettingsDocument = AISettings & Document;

@Schema({ timestamps: true })
export class AISettings {
  @Prop({
    type: Types.ObjectId,
    ref: 'Business',
    required: true,
    unique: true,
  })
  business: Types.ObjectId;

  @Prop()
  greetingMessage?: string;

  @Prop()
  fallbackMessage?: string;

  @Prop({
    default: 'professional',
  })
  tone?: string;

  @Prop({ default: 'medium' })
  responseLength?: string;

  @Prop({ default: false })
  useEmojis?: boolean;

  @Prop({ default: true })
  alwaysGreetByName?: boolean;

  @Prop({ default: false })
  askForPaymentBeforeConfirm?: boolean;

  @Prop()
  customPrompt?: string;
}

export const AISettingsSchema = SchemaFactory.createForClass(AISettings);
