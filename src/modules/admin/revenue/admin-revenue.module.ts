import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import {
  Booking,
  BookingSchema,
} from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionSchema,
} from '../../businesses/schemas/subscription.schema';
import { Payment, PaymentSchema } from '../../payments/schemas/payment.schema';
import { Member, MemberSchema } from '../../users/schemas/member.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminRevenueController } from './admin-revenue.controller';
import { AdminRevenueService } from './admin-revenue.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      { name: BusinessSubscription.name, schema: BusinessSubscriptionSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: Member.name, schema: MemberSchema },
    ]),
  ],
  controllers: [AdminRevenueController],
  providers: [AdminRevenueService, AdminRoleGuard],
  exports: [AdminRevenueService],
})
export class AdminRevenueModule {}
