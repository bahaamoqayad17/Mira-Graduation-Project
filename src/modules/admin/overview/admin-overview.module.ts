import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { AdminHealthModule } from '../health/admin-health.module';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionSchema,
} from '../../businesses/schemas/subscription.schema';
import { Booking, BookingSchema } from '../../bookings/schemas/booking.schema';
import {
  Conversation,
  ConversationSchema,
} from '../../conversations/schemas/conversation.schema';
import { Message, MessageSchema } from '../../messages/schemas/message.schema';
import { Payment, PaymentSchema } from '../../payments/schemas/payment.schema';
import {
  SupportTicket,
  SupportTicketSchema,
} from '../../support-tickets/schemas/support-ticket.schema';
import { Member, MemberSchema } from '../../users/schemas/member.schema';
import { AdminOverviewController } from './admin-overview.controller';
import { AdminOverviewService } from './admin-overview.service';

@Module({
  imports: [
    AuthModule,
    AdminHealthModule,
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      { name: BusinessSubscription.name, schema: BusinessSubscriptionSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: SupportTicket.name, schema: SupportTicketSchema },
      { name: Member.name, schema: MemberSchema },
    ]),
  ],
  controllers: [AdminOverviewController],
  providers: [AdminOverviewService, AdminRoleGuard],
  exports: [AdminOverviewService],
})
export class AdminOverviewModule {}
