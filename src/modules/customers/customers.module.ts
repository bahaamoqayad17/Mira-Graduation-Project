import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Customer, CustomerSchema } from './schemas/customer.schema';
import {
  CustomerNote,
  CustomerNoteSchema,
} from './schemas/customer-note.schema';
import { Booking, BookingSchema } from '../bookings/schemas/booking.schema';
import { Service, ServiceSchema } from '../services/schemas/service.schema';
import {
  Category,
  CategorySchema,
} from '../categories/schemas/category.schema';
import { AuthModule } from '../../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { CustomersService } from './customers.service';
import { CustomersController } from './customers.controller';
import { CustomerBookingInsightsService } from './customer-booking-insights.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
      { name: CustomerNote.name, schema: CustomerNoteSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Category.name, schema: CategorySchema },
    ]),
    AuthModule, // Import AuthModule to use MemberRolesGuard
    UsersModule, // Import UsersModule to get access to Member model for MemberRolesGuard
  ],
  controllers: [CustomersController],
  providers: [CustomersService, CustomerBookingInsightsService],
  exports: [CustomersService, CustomerBookingInsightsService, MongooseModule],
})
export class CustomersModule {}
