import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../auth/auth.module';
import { BookingsModule } from '../bookings/bookings.module';
import { Booking, BookingSchema } from '../bookings/schemas/booking.schema';
import { Waitlist, WaitlistSchema } from '../bookings/schemas/waitlist.schema';
import { Business, BusinessSchema } from '../businesses/schemas/business.schema';
import { BusinessHours, BusinessHoursSchema } from '../businesses/schemas/business-hours.schema';
import { Customer, CustomerSchema } from '../customers/schemas/customer.schema';
import { Service, ServiceSchema } from '../services/schemas/service.schema';
import { Member, MemberSchema } from '../users/schemas/member.schema';
import { StaffAvailability, StaffAvailabilitySchema } from '../users/schemas/staff-availability.schema';
import { ProviderAvailabilityService } from './provider-availability.service';
import { ProviderBookingsService } from './provider-bookings.service';
import { ProviderBusinessesService } from './provider-businesses.service';
import { ProviderController } from './provider.controller';
import { ProviderDashboardService } from './provider-dashboard.service';
import { ProviderEarningsService } from './provider-earnings.service';
import { ProviderGuestsService } from './provider-guests.service';
import { ProviderMemberGuard } from './guards/provider-member.guard';
import { ProviderServicesService } from './provider-services.service';
import { ProviderWaitlistService } from './provider-waitlist.service';

@Module({
  imports: [
    AuthModule,
    BookingsModule,
    MongooseModule.forFeature([
      { name: Booking.name, schema: BookingSchema },
      { name: Waitlist.name, schema: WaitlistSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: BusinessHours.name, schema: BusinessHoursSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Member.name, schema: MemberSchema },
      { name: StaffAvailability.name, schema: StaffAvailabilitySchema },
    ]),
  ],
  controllers: [ProviderController],
  providers: [
    ProviderMemberGuard,
    ProviderBusinessesService,
    ProviderDashboardService,
    ProviderBookingsService,
    ProviderAvailabilityService,
    ProviderServicesService,
    ProviderWaitlistService,
    ProviderGuestsService,
    ProviderEarningsService,
  ],
})
export class ProviderModule {}
