import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { AdminGuestsController } from './admin-guests.controller';
import { AdminGuestsService } from './admin-guests.service';
import {
  Customer,
  CustomerSchema,
} from '../../customers/schemas/customer.schema';
import {
  Conversation,
  ConversationSchema,
} from '../../conversations/schemas/conversation.schema';
import { Booking, BookingSchema } from '../../bookings/schemas/booking.schema';
import { Payment, PaymentSchema } from '../../payments/schemas/payment.schema';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import {
  CustomerFeedback,
  CustomerFeedbackSchema,
} from '../../feedback/schemas/customer-feedback.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Conversation.name, schema: ConversationSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: CustomerFeedback.name, schema: CustomerFeedbackSchema },
    ]),
  ],
  controllers: [AdminGuestsController],
  providers: [AdminGuestsService, AdminRoleGuard],
  exports: [AdminGuestsService],
})
export class AdminGuestsModule {}
