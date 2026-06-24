import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { SharedModule } from '../../../shared/shared.module';
import { SupportTicketsModule } from '../../support-tickets/support-tickets.module';
import {
  Booking,
  BookingSchema,
} from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import {
  Conversation,
  ConversationSchema,
} from '../../conversations/schemas/conversation.schema';
import { Customer, CustomerSchema } from '../../customers/schemas/customer.schema';
import { Message, MessageSchema } from '../../messages/schemas/message.schema';
import {
  SupportTicket,
  SupportTicketSchema,
} from '../../support-tickets/schemas/support-ticket.schema';
import { User, UserSchema } from '../../users/schemas/user.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminConversationsController } from './admin-conversations.controller';
import { AdminConversationsService } from './admin-conversations.service';

@Module({
  imports: [
    AuthModule,
    SharedModule,
    SupportTicketsModule,
    MongooseModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: SupportTicket.name, schema: SupportTicketSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [AdminConversationsController],
  providers: [AdminConversationsService, AdminRoleGuard],
  exports: [AdminConversationsService],
})
export class AdminConversationsModule {}
