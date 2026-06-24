import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Service, ServiceSchema } from './schemas/service.schema';
import { Booking, BookingSchema } from '../bookings/schemas/booking.schema';
import {
  Category,
  CategorySchema,
} from '../categories/schemas/category.schema';
import { AuthModule } from '../../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { ServicesService } from './services.service';
import { ServicesController } from './services.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Service.name, schema: ServiceSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Category.name, schema: CategorySchema },
    ]),
    AuthModule, // Import AuthModule to use MemberRolesGuard
    UsersModule, // Import UsersModule to get access to Member model for MemberRolesGuard
  ],
  controllers: [ServicesController],
  providers: [ServicesService],
  exports: [ServicesService, MongooseModule],
})
export class ServicesModule {}
