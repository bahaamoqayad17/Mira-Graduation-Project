import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { StripeService } from './stripe.service';
import { StripeWebhookController } from './stripe-webhook.controller';
import { TwilioModule } from '../twilio/twilio.module';
import integrationsConfig from '../../config/integrations.config';
import {
  Payment,
  PaymentSchema,
} from 'src/modules/payments/schemas/payment.schema';
import {
  Booking,
  BookingSchema,
} from 'src/modules/bookings/schemas/booking.schema';
import {
  Business,
  BusinessSchema,
} from 'src/modules/businesses/schemas/business.schema';
import { Plan, PlanSchema } from 'src/modules/businesses/schemas/plan.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionSchema,
} from 'src/modules/businesses/schemas/subscription.schema';
import {
  Customer,
  CustomerSchema,
} from 'src/modules/customers/schemas/customer.schema';
import { SharedModule } from '../../shared/shared.module';
import { ContextModule } from 'src/modules/ai/context/context.module';

@Module({
  imports: [
    ConfigModule.forFeature(integrationsConfig),
    TwilioModule,
    SharedModule,
    ContextModule,
    MongooseModule.forFeature([
      { name: Payment.name, schema: PaymentSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: Plan.name, schema: PlanSchema },
      { name: Customer.name, schema: CustomerSchema },
      {
        name: BusinessSubscription.name,
        schema: BusinessSubscriptionSchema,
      },
    ]),
  ],
  controllers: [StripeWebhookController],
  providers: [StripeService],
  exports: [StripeService],
})
export class StripeModule {}
