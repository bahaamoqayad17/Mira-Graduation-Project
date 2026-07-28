import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { SharedModule } from '../../../shared/shared.module';
import { ContextModule } from '../../ai/context/context.module';
import { Booking, BookingSchema } from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionSchema,
} from '../../businesses/schemas/subscription.schema';
import {
  BusinessInvoice,
  BusinessInvoiceSchema,
} from '../../businesses/schemas/business-invoice.schema';
import {
  BusinessPaymentAttempt,
  BusinessPaymentAttemptSchema,
} from '../../businesses/schemas/business-payment-attempt.schema';
import {
  Conversation,
  ConversationSchema,
} from '../../conversations/schemas/conversation.schema';
import { Customer, CustomerSchema } from '../../customers/schemas/customer.schema';
import { Message, MessageSchema } from '../../messages/schemas/message.schema';
import { Payment, PaymentSchema } from '../../payments/schemas/payment.schema';
import {
  SupportTicket,
  SupportTicketSchema,
} from '../../support-tickets/schemas/support-ticket.schema';
import { User, UserSchema } from '../../users/schemas/user.schema';
import { Member, MemberSchema } from '../../users/schemas/member.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminBusinessesController } from './admin-businesses.controller';
import { AdminBusinessesService } from './admin-businesses.service';

@Module({
  imports: [
    AuthModule,
    SharedModule,
    ContextModule,
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      { name: User.name, schema: UserSchema },
      { name: BusinessSubscription.name, schema: BusinessSubscriptionSchema },
      { name: BusinessInvoice.name, schema: BusinessInvoiceSchema },
      {
        name: BusinessPaymentAttempt.name,
        schema: BusinessPaymentAttemptSchema,
      },
      { name: Booking.name, schema: BookingSchema },
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: SupportTicket.name, schema: SupportTicketSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Member.name, schema: MemberSchema },
    ]),
  ],
  controllers: [AdminBusinessesController],
  providers: [AdminBusinessesService, AdminRoleGuard],
  exports: [AdminBusinessesService],
})
export class AdminBusinessesModule {}
