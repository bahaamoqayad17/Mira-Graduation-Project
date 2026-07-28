import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Booking, BookingSchema } from './schemas/booking.schema';
import { Waitlist, WaitlistSchema } from './schemas/waitlist.schema';
import {
  BusinessHours,
  BusinessHoursSchema,
} from '../businesses/schemas/business-hours.schema';
import {
  Business,
  BusinessSchema,
} from '../businesses/schemas/business.schema';
import {
  BusinessBillingUsageEvent,
  BusinessBillingUsageEventSchema,
} from '../businesses/schemas/billing-usage-event.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionSchema,
} from '../businesses/schemas/subscription.schema';
import { Service, ServiceSchema } from '../services/schemas/service.schema';
import {
  StaffAvailability,
  StaffAvailabilitySchema,
} from '../users/schemas/staff-availability.schema';
import { Member, MemberSchema } from '../users/schemas/member.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { BookingsService } from './bookings.service';
import { BookingsScheduler } from './bookings.scheduler';
import { AvailabilityService } from './availability.service';
import { WaitlistService } from './waitlist.service';
import { BookingsController } from './bookings.controller';
import { WaitlistController } from './waitlist.controller';
import { AuthModule } from '../../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { CustomersModule } from '../customers/customers.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Booking.name, schema: BookingSchema },
      { name: Waitlist.name, schema: WaitlistSchema },
      { name: BusinessHours.name, schema: BusinessHoursSchema },
      { name: Business.name, schema: BusinessSchema },
      {
        name: BusinessBillingUsageEvent.name,
        schema: BusinessBillingUsageEventSchema,
      },
      {
        name: BusinessSubscription.name,
        schema: BusinessSubscriptionSchema,
      },
      { name: Service.name, schema: ServiceSchema },
      { name: StaffAvailability.name, schema: StaffAvailabilitySchema },
      { name: Member.name, schema: MemberSchema },
      { name: User.name, schema: UserSchema },
    ]),
    AuthModule,
    UsersModule,
    CustomersModule,
  ],
  controllers: [BookingsController, WaitlistController],
  providers: [
    BookingsService,
    BookingsScheduler,
    AvailabilityService,
    WaitlistService,
  ],
  exports: [
    BookingsService,
    AvailabilityService,
    WaitlistService,
    MongooseModule,
  ],
})
export class BookingsModule {}
