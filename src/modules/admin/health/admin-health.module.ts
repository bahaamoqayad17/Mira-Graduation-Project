import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { StripeModule } from '../../../integrations/stripe/stripe.module';
import { SquareModule } from '../../../integrations/square/square.module';
import { TwilioModule } from '../../../integrations/twilio/twilio.module';
import { Message, MessageSchema } from '../../messages/schemas/message.schema';
import { VectorStyleModule } from '../../ai/vector-style/vector-style.module';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminHealthController } from './admin-health.controller';
import { AdminHealthService } from './admin-health.service';

@Module({
  imports: [
    AuthModule,
    TwilioModule,
    StripeModule,
    SquareModule,
    VectorStyleModule,
    MongooseModule.forFeature([{ name: Message.name, schema: MessageSchema }]),
  ],
  controllers: [AdminHealthController],
  providers: [AdminHealthService, AdminRoleGuard],
  exports: [AdminHealthService],
})
export class AdminHealthModule {}
