import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { AuditLog, AuditLogSchema } from '../../../shared/schemas/audit-log.schema';
import { Booking, BookingSchema } from '../../bookings/schemas/booking.schema';
import { Waitlist, WaitlistSchema } from '../../bookings/schemas/waitlist.schema';
import { Business, BusinessSchema } from '../../businesses/schemas/business.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionSchema,
} from '../../businesses/schemas/subscription.schema';
import {
  Conversation,
  ConversationSchema,
} from '../../conversations/schemas/conversation.schema';
import { Customer, CustomerSchema } from '../../customers/schemas/customer.schema';
import {
  CustomerFeedback,
  CustomerFeedbackSchema,
} from '../../feedback/schemas/customer-feedback.schema';
import {
  ProviderFeedback,
  ProviderFeedbackSchema,
} from '../../feedback/schemas/provider-feedback.schema';
import { Payment, PaymentSchema } from '../../payments/schemas/payment.schema';
import {
  SupportTicket,
  SupportTicketSchema,
} from '../../support-tickets/schemas/support-ticket.schema';
import { Member, MemberSchema } from '../../users/schemas/member.schema';
import { User, UserSchema } from '../../users/schemas/user.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminSearchController } from './admin-search.controller';
import { AdminSearchService } from './admin-search.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      { name: User.name, schema: UserSchema },
      { name: Member.name, schema: MemberSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Conversation.name, schema: ConversationSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Waitlist.name, schema: WaitlistSchema },
      { name: BusinessSubscription.name, schema: BusinessSubscriptionSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: SupportTicket.name, schema: SupportTicketSchema },
      { name: CustomerFeedback.name, schema: CustomerFeedbackSchema },
      { name: ProviderFeedback.name, schema: ProviderFeedbackSchema },
      { name: AuditLog.name, schema: AuditLogSchema },
    ]),
  ],
  controllers: [AdminSearchController],
  providers: [AdminSearchService, AdminRoleGuard],
  exports: [AdminSearchService],
})
export class AdminSearchModule {}
