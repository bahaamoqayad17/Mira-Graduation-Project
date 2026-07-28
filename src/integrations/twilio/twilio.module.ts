import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { TwilioService } from './twilio.service';
import { TwilioSmsWebhookController } from './twilio-sms-webhook.controller';
import integrationsConfig from 'src/config/integrations.config';
import {
  Business,
  BusinessSchema,
} from 'src/modules/businesses/schemas/business.schema';
import {
  BusinessChannel,
  BusinessChannelSchema,
} from 'src/modules/businesses/schemas/business-channel.schema';
import {
  AISettings,
  AISettingsSchema,
} from 'src/modules/businesses/schemas/ai-settings.schema';
import {
  Message,
  MessageSchema,
} from 'src/modules/messages/schemas/message.schema';
import {
  Customer,
  CustomerSchema,
} from 'src/modules/customers/schemas/customer.schema';
import {
  Conversation,
  ConversationSchema,
} from 'src/modules/conversations/schemas/conversation.schema';
import { FeedbackModule } from 'src/modules/feedback/feedback.module';
import { MiraCentralModule } from 'src/modules/mira-central/mira-central.module';

@Module({
  imports: [
    ConfigModule.forFeature(integrationsConfig),
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      { name: BusinessChannel.name, schema: BusinessChannelSchema },
      { name: AISettings.name, schema: AISettingsSchema },
      { name: Message.name, schema: MessageSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Conversation.name, schema: ConversationSchema },
    ]),
    FeedbackModule,
    MiraCentralModule,
  ],
  controllers: [TwilioSmsWebhookController],
  providers: [TwilioService],
  exports: [TwilioService],
})
export class TwilioModule {}
