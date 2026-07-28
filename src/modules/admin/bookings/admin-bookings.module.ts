import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { Booking, BookingSchema } from '../../bookings/schemas/booking.schema';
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
import { Payment, PaymentSchema } from '../../payments/schemas/payment.schema';
import { Service, ServiceSchema } from '../../services/schemas/service.schema';
import { Member, MemberSchema } from '../../users/schemas/member.schema';
import { User, UserSchema } from '../../users/schemas/user.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminBookingsController } from './admin-bookings.controller';
import { AdminBookingsService } from './admin-bookings.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: Booking.name, schema: BookingSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Member.name, schema: MemberSchema },
      { name: User.name, schema: UserSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
    ]),
  ],
  controllers: [AdminBookingsController],
  providers: [AdminBookingsService, AdminRoleGuard],
  exports: [AdminBookingsService],
})
export class AdminBookingsModule {}
