import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import {
  CustomerFeedback,
  CustomerFeedbackSchema,
} from '../../feedback/schemas/customer-feedback.schema';
import {
  ProviderFeedback,
  ProviderFeedbackSchema,
} from '../../feedback/schemas/provider-feedback.schema';
import { Customer, CustomerSchema } from '../../customers/schemas/customer.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminFeedbackController } from './admin-feedback.controller';
import { AdminFeedbackService } from './admin-feedback.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: CustomerFeedback.name, schema: CustomerFeedbackSchema },
      { name: ProviderFeedback.name, schema: ProviderFeedbackSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: Customer.name, schema: CustomerSchema },
    ]),
  ],
  controllers: [AdminFeedbackController],
  providers: [AdminFeedbackService, AdminRoleGuard],
  exports: [AdminFeedbackService],
})
export class AdminFeedbackModule {}
