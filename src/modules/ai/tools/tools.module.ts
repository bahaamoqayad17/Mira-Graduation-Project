import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ToolsService } from './tools.service';
import { AvailabilityTool } from './handlers/availability.tool';
import { BookingToolSupportService } from './handlers/booking-tool-support.service';
import { CancelBookingTool } from './handlers/cancel-booking.tool';
import { CheckPaymentStatusTool } from './handlers/check-payment-status.tool';
import { GetCustomerBookingsTool } from './handlers/get-customer-bookings.tool';
import { RescheduleBookingTool } from './handlers/reschedule-booking.tool';
import { ScheduleBookingTool } from './handlers/schedule-booking.tool';
import { UpdateCustomerIdentityTool } from './handlers/update-customer-identity.tool';
import { WaitlistTool } from './handlers/waitlist.tool';
import { Service, ServiceSchema } from '../../services/schemas/service.schema';
import {
  Customer,
  CustomerSchema,
} from '../../customers/schemas/customer.schema';
import { Booking, BookingSchema } from '../../bookings/schemas/booking.schema';
import {
  Waitlist,
  WaitlistSchema,
} from '../../bookings/schemas/waitlist.schema';
import { Payment, PaymentSchema } from '../../payments/schemas/payment.schema';
import { BookingsModule } from '../../bookings/bookings.module';
import { CustomersModule } from '../../customers/customers.module';
import { ServicesModule } from '../../services/services.module';
import { PaymentsModule } from '../../payments/payments.module';
import { BusinessesModule } from '../../businesses/businesses.module';
import { ContextModule } from '../context/context.module';
import { StripeModule } from '../../../integrations/stripe/stripe.module';
import { SquareModule } from '../../../integrations/square/square.module';
import { TwilioModule } from '../../../integrations/twilio/twilio.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Service.name, schema: ServiceSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Waitlist.name, schema: WaitlistSchema },
      { name: Payment.name, schema: PaymentSchema },
    ]),
    BookingsModule,
    CustomersModule,
    ServicesModule,
    PaymentsModule,
    BusinessesModule,
    ContextModule,
    StripeModule,
    SquareModule,
    TwilioModule,
  ],
  providers: [
    ToolsService,
    AvailabilityTool,
    BookingToolSupportService,
    ScheduleBookingTool,
    GetCustomerBookingsTool,
    RescheduleBookingTool,
    CancelBookingTool,
    CheckPaymentStatusTool,
    UpdateCustomerIdentityTool,
    WaitlistTool,
  ],
  exports: [ToolsService],
})
export class ToolsModule {}
