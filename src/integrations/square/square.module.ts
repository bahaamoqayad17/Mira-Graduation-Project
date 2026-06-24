import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { SquareOAuthService } from './square-oauth.service';
import { SquareApiClient } from './square-api.client';
import { SquareWebhookController } from './square-webhook.controller';
import { SquareWebhookService } from './square-webhook.service';
import { SquareSyncService } from './square-sync.service';
import { SquareSyncScheduler } from './square-sync.scheduler';
import { SquareWebhookSubscriptionService } from './square-webhook-subscription.service';
import { SquareCustomerService } from './square-customer.service';
import {
  Business,
  BusinessSchema,
} from '../../modules/businesses/schemas/business.schema';
import {
  Service,
  ServiceSchema,
} from '../../modules/services/schemas/service.schema';
import {
  Category,
  CategorySchema,
} from '../../modules/categories/schemas/category.schema';
import {
  Customer,
  CustomerSchema,
} from '../../modules/customers/schemas/customer.schema';
import {
  Booking,
  BookingSchema,
} from '../../modules/bookings/schemas/booking.schema';
import {
  Member,
  MemberSchema,
} from '../../modules/users/schemas/member.schema';
import integrationsConfig from '../../config/integrations.config';
import { ContextModule } from '../../modules/ai/context/context.module';

@Module({
  imports: [
    ConfigModule.forFeature(integrationsConfig),
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      { name: Category.name, schema: CategorySchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Member.name, schema: MemberSchema },
    ]),
    forwardRef(() => ContextModule), // Use forwardRef to be safe against potential cycles with AI module
  ],
  controllers: [SquareWebhookController],
  providers: [
    SquareOAuthService,
    SquareApiClient,
    SquareWebhookService,
    SquareSyncService,
    SquareSyncScheduler,
    SquareWebhookSubscriptionService,
    SquareCustomerService,
  ],
  exports: [
    SquareOAuthService,
    SquareApiClient,
    SquareSyncService,
    SquareWebhookSubscriptionService,
    SquareCustomerService,
  ],
})
export class SquareModule {}
