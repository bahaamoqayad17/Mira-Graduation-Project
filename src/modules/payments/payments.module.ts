import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Payment, PaymentSchema } from './schemas/payment.schema';
import { Payout, PayoutSchema } from './schemas/payout.schema';
import { AuthModule } from '../../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { PayoutsService } from './payouts.service';
import { PayoutsController } from './payouts.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Payment.name, schema: PaymentSchema },
      { name: Payout.name, schema: PayoutSchema },
    ]),
    AuthModule, // Import AuthModule to use MemberRolesGuard
    UsersModule, // Import UsersModule to get access to Member model for MemberRolesGuard
  ],
  controllers: [PaymentsController, PayoutsController],
  providers: [PaymentsService, PayoutsService],
  exports: [PaymentsService, PayoutsService, MongooseModule],
})
export class PaymentsModule {}
