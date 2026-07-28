import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Business, BusinessSchema } from './schemas/business.schema';
import {
  BusinessHours,
  BusinessHoursSchema,
} from './schemas/business-hours.schema';
import {
  BusinessChannel,
  BusinessChannelSchema,
} from './schemas/business-channel.schema';
import { AISettings, AISettingsSchema } from './schemas/ai-settings.schema';
import { Plan, PlanSchema } from './schemas/plan.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionSchema,
} from './schemas/subscription.schema';
import {
  BusinessBillingUsageEvent,
  BusinessBillingUsageEventSchema,
} from './schemas/billing-usage-event.schema';
import {
  BusinessInvoice,
  BusinessInvoiceSchema,
} from './schemas/business-invoice.schema';
import {
  BusinessPaymentAttempt,
  BusinessPaymentAttemptSchema,
} from './schemas/business-payment-attempt.schema';
import { Member, MemberSchema } from '../users/schemas/member.schema';
import { Booking, BookingSchema } from '../bookings/schemas/booking.schema';
import { Service, ServiceSchema } from '../services/schemas/service.schema';
import { Message, MessageSchema } from '../messages/schemas/message.schema';
import { Customer, CustomerSchema } from '../customers/schemas/customer.schema';
import { BusinessesService } from './businesses.service';
import { BusinessesController } from './businesses.controller';
import { BusinessHoursService } from './business-hours.service';
import { BusinessHoursController } from './business-hours.controller';
import { OnboardingService } from './onboarding/onboarding.service';
import { OnboardingController } from './onboarding/onboarding.controller';
import { SetupMiraOnboardingController } from './onboarding/setup-mira.controller';
import { SetupMiraOnboardingService } from './onboarding/setup-mira.service';
import { SquareOAuthCallbackController } from './square-oauth-callback.controller';
import { AISettingsController } from './ai-settings.controller';
import { TeamMembersController } from './team-members/team-members.controller';
import { TeamMembersService } from './team-members/team-members.service';
import { AuthModule } from '../../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { StripeModule } from '../../integrations/stripe/stripe.module';
import { TwilioModule } from '../../integrations/twilio/twilio.module';
import { SquareModule } from '../../integrations/square/square.module';
import { SharedModule } from '../../shared/shared.module';
import { ContextModule } from '../ai/context/context.module';
import { MiraDemoLimitService } from './mira-demo-limit.service';
import { FeedbackModule } from '../feedback/feedback.module';
import { BusinessBillingComputationService } from './billing/business-billing-computation.service';
import { BusinessBillingScheduler } from './billing/business-billing.scheduler';
import { BusinessBillingPaymentService } from './billing/business-billing-payment.service';
import { BusinessBillingCollectionScheduler } from './billing/business-billing-collection.scheduler';
import { BusinessTwilioNumberMigrationService } from './business-twilio-number-migration.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      { name: BusinessHours.name, schema: BusinessHoursSchema },
      { name: BusinessChannel.name, schema: BusinessChannelSchema },
      { name: AISettings.name, schema: AISettingsSchema },
      { name: Plan.name, schema: PlanSchema },
      {
        name: BusinessSubscription.name,
        schema: BusinessSubscriptionSchema,
      },
      {
        name: BusinessBillingUsageEvent.name,
        schema: BusinessBillingUsageEventSchema,
      },
      {
        name: BusinessInvoice.name,
        schema: BusinessInvoiceSchema,
      },
      {
        name: BusinessPaymentAttempt.name,
        schema: BusinessPaymentAttemptSchema,
      },
      { name: Member.name, schema: MemberSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Message.name, schema: MessageSchema },
      { name: Customer.name, schema: CustomerSchema },
    ]),
    forwardRef(() => AuthModule), // Use forwardRef to break circular dependency
    UsersModule, // Import UsersModule to get access to Member model for MemberRolesGuard
    forwardRef(() => StripeModule),
    TwilioModule,
    SquareModule,
    SharedModule,
    ContextModule,
    FeedbackModule,
  ],
  controllers: [
    BusinessesController,
    OnboardingController,
    SetupMiraOnboardingController,
    BusinessHoursController,
    SquareOAuthCallbackController,
    AISettingsController,
    TeamMembersController,
  ],
  providers: [
    BusinessesService,
    OnboardingService,
    SetupMiraOnboardingService,
    BusinessHoursService,
    TeamMembersService,
    MiraDemoLimitService,
    BusinessBillingComputationService,
    BusinessBillingScheduler,
    BusinessBillingPaymentService,
    BusinessBillingCollectionScheduler,
    BusinessTwilioNumberMigrationService,
  ],
  exports: [
    BusinessesService,
    BusinessHoursService,
    MiraDemoLimitService,
    BusinessBillingComputationService,
    BusinessBillingPaymentService,
    MongooseModule,
  ],
})
export class BusinessesModule {}
