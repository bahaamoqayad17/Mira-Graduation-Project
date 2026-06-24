import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { Message, MessageSchema } from '../../messages/schemas/message.schema';
import { AdminMessagingController } from './admin-messaging.controller';
import { AdminMessagingService } from './admin-messaging.service';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([{ name: Message.name, schema: MessageSchema }]),
  ],
  controllers: [AdminMessagingController],
  providers: [AdminMessagingService, AdminRoleGuard],
  exports: [AdminMessagingService],
})
export class AdminMessagingModule {}
