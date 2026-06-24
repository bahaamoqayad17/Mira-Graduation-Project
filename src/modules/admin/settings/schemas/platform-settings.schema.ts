import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PlatformSettingsDocument = PlatformSettings & Document;

@Schema({ timestamps: true })
export class PlatformSettings {
  @Prop({ required: true, unique: true, default: 'platform' })
  key: string;

  @Prop({ default: 'en' })
  defaultLocale: string;

  @Prop({ default: 'USD' })
  defaultCurrency: string;

  @Prop()
  supportEmail?: string;

  @Prop({
    type: {
      enabled: { type: Boolean, default: false },
      message: { type: String, required: false },
    },
    default: {},
  })
  maintenanceBanner?: {
    enabled?: boolean;
    message?: string;
  };

  @Prop({ default: 'openai/gpt-5-mini' })
  defaultAiModel: string;

  @Prop({
    enum: ['pending_setup', 'active', 'paused', 'inactive', 'degraded'],
    default: 'active',
  })
  defaultMiraStatusForNewBusinesses: string;

  @Prop({ default: 14 })
  trialLengthDays: number;

  @Prop({ default: true })
  signupEnabled: boolean;

  @Prop({ type: [String], default: [] })
  adminNotificationEmails: string[];

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformSettingsSchema =
  SchemaFactory.createForClass(PlatformSettings);
