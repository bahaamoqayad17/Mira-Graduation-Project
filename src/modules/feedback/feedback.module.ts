import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FeedbackController } from './feedback.controller';
import { FeedbackService } from './feedback.service';
import {
  CustomerFeedback,
  CustomerFeedbackSchema,
} from './schemas/customer-feedback.schema';
import {
  ProviderFeedback,
  ProviderFeedbackSchema,
} from './schemas/provider-feedback.schema';
import { Booking, BookingSchema } from '../bookings/schemas/booking.schema';
import {
  Customer,
  CustomerSchema,
} from '../customers/schemas/customer.schema';
import { Member, MemberSchema } from '../users/schemas/member.schema';
import {
  Conversation,
  ConversationSchema,
} from '../conversations/schemas/conversation.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CustomerFeedback.name, schema: CustomerFeedbackSchema },
      { name: ProviderFeedback.name, schema: ProviderFeedbackSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Member.name, schema: MemberSchema },
      { name: Conversation.name, schema: ConversationSchema },
    ]),
  ],
  controllers: [FeedbackController],
  providers: [FeedbackService],
  exports: [FeedbackService],
})
export class FeedbackModule {}
