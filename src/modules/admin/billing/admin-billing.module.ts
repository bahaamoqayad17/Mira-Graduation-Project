import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { StripeModule } from '../../../integrations/stripe/stripe.module';
import { SharedModule } from '../../../shared/shared.module';
import {
  Booking,
  BookingSchema,
} from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import {
  BusinessBillingUsageEvent,
  BusinessBillingUsageEventSchema,
} from '../../businesses/schemas/billing-usage-event.schema';
import {
  BusinessInvoice,
  BusinessInvoiceSchema,
} from '../../businesses/schemas/business-invoice.schema';
import {
  BusinessPaymentAttempt,
  BusinessPaymentAttemptSchema,
} from '../../businesses/schemas/business-payment-attempt.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionSchema,
} from '../../businesses/schemas/subscription.schema';
import { Customer, CustomerSchema } from '../../customers/schemas/customer.schema';
import { Payment, PaymentSchema } from '../../payments/schemas/payment.schema';
import { Member, MemberSchema } from '../../users/schemas/member.schema';
import { User, UserSchema } from '../../users/schemas/user.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminBillingController } from './admin-billing.controller';
import { AdminBillingService } from './admin-billing.service';

@Module({
  imports: [
    AuthModule,
    SharedModule,
    StripeModule,
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      {
        name: BusinessBillingUsageEvent.name,
        schema: BusinessBillingUsageEventSchema,
      },
      { name: BusinessInvoice.name, schema: BusinessInvoiceSchema },
      {
        name: BusinessPaymentAttempt.name,
        schema: BusinessPaymentAttemptSchema,
      },
      { name: BusinessSubscription.name, schema: BusinessSubscriptionSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: Member.name, schema: MemberSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [AdminBillingController],
  providers: [AdminBillingService, AdminRoleGuard],
  exports: [AdminBillingService],
})
export class AdminBillingModule {}
