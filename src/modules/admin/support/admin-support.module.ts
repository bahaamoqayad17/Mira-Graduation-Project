import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { SupportTicketsModule } from '../../support-tickets/support-tickets.module';
import {
  SupportTicket,
  SupportTicketSchema,
} from '../../support-tickets/schemas/support-ticket.schema';
import {
  SupportTicketMessage,
  SupportTicketMessageSchema,
} from '../../support-tickets/schemas/support-ticket-message.schema';
import { Business, BusinessSchema } from '../../businesses/schemas/business.schema';
import { Customer, CustomerSchema } from '../../customers/schemas/customer.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminSupportController } from './admin-support.controller';
import { AdminSupportService } from './admin-support.service';

@Module({
  imports: [
    AuthModule,
    SupportTicketsModule,
    MongooseModule.forFeature([
      { name: SupportTicket.name, schema: SupportTicketSchema },
      { name: SupportTicketMessage.name, schema: SupportTicketMessageSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: Customer.name, schema: CustomerSchema },
    ]),
  ],
  controllers: [AdminSupportController],
  providers: [AdminSupportService, AdminRoleGuard],
  exports: [AdminSupportService],
})
export class AdminSupportModule {}
