import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import {
  Conversation,
  ConversationSchema,
} from '../../conversations/schemas/conversation.schema';
import { Customer, CustomerSchema } from '../../customers/schemas/customer.schema';
import { Message, MessageSchema } from '../../messages/schemas/message.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminMiraController } from './admin-mira.controller';
import { AdminMiraService } from './admin-mira.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: Message.name, schema: MessageSchema },
      { name: Conversation.name, schema: ConversationSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: Customer.name, schema: CustomerSchema },
    ]),
  ],
  controllers: [AdminMiraController],
  providers: [AdminMiraService, AdminRoleGuard],
  exports: [AdminMiraService],
})
export class AdminMiraModule {}
