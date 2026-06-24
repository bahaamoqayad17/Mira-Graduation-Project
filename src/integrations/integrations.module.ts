import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TwilioModule } from './twilio/twilio.module';
import { StripeModule } from './stripe/stripe.module';
import { SquareModule } from './square/square.module';

/**
 * Main integrations module
 * Import all integration modules here
 */
@Module({
  imports: [ConfigModule, TwilioModule, StripeModule, SquareModule],
  exports: [TwilioModule, StripeModule, SquareModule],
})
export class IntegrationsModule {}
