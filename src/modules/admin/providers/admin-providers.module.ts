import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { Booking, BookingSchema } from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import { Customer, CustomerSchema } from '../../customers/schemas/customer.schema';
import { Service, ServiceSchema } from '../../services/schemas/service.schema';
import {
  Member,
  MemberSchema,
} from '../../users/schemas/member.schema';
import {
  StaffAvailability,
  StaffAvailabilitySchema,
} from '../../users/schemas/staff-availability.schema';
import {
  StaffTimeOff,
  StaffTimeOffSchema,
} from '../../users/schemas/staff-time-off.schema';
import { User, UserSchema } from '../../users/schemas/user.schema';
import { AdminProvidersController } from './admin-providers.controller';
import { AdminProvidersService } from './admin-providers.service';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: Member.name, schema: MemberSchema },
      { name: User.name, schema: UserSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: StaffAvailability.name, schema: StaffAvailabilitySchema },
      { name: StaffTimeOff.name, schema: StaffTimeOffSchema },
    ]),
  ],
  controllers: [AdminProvidersController],
  providers: [AdminProvidersService, AdminRoleGuard],
  exports: [AdminProvidersService],
})
export class AdminProvidersModule {}
