import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { MiraCentralModule } from '../../mira-central/mira-central.module';
import {
  CentralConversation,
  CentralConversationSchema,
} from '../../mira-central/schemas/central-conversation.schema';
import {
  CentralMessage,
  CentralMessageSchema,
} from '../../mira-central/schemas/central-message.schema';
import {
  CentralLead,
  CentralLeadSchema,
} from '../../mira-central/schemas/central-lead.schema';
import {
  CentralSupportIntake,
  CentralSupportIntakeSchema,
} from '../../mira-central/schemas/central-support-intake.schema';
import {
  CentralHandoff,
  CentralHandoffSchema,
} from '../../mira-central/schemas/central-handoff.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminMiraCentralController } from './admin-mira-central.controller';
import { AdminMiraCentralService } from './admin-mira-central.service';

@Module({
  imports: [
    AuthModule,
    MiraCentralModule,
    MongooseModule.forFeature([
      {
        name: CentralConversation.name,
        schema: CentralConversationSchema,
      },
      {
        name: CentralMessage.name,
        schema: CentralMessageSchema,
      },
      {
        name: CentralLead.name,
        schema: CentralLeadSchema,
      },
      {
        name: CentralSupportIntake.name,
        schema: CentralSupportIntakeSchema,
      },
      {
        name: CentralHandoff.name,
        schema: CentralHandoffSchema,
      },
    ]),
  ],
  controllers: [AdminMiraCentralController],
  providers: [AdminMiraCentralService, AdminRoleGuard],
  exports: [AdminMiraCentralService],
})
export class AdminMiraCentralModule {}
