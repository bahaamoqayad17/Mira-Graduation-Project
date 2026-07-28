import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LLMModule } from '../ai/llm/llm.module';
import { MiraCentralBusinessSetupAgent } from './agents/business-setup';
import { MiraCentralFormatterAgent } from './agents/formatter';
import { MiraCentralGuestDiscoveryAgent } from './agents/guest-discovery';
import { MiraCentralManagerAgent } from './agents/manager';
import { MiraCentralProviderHelpAgent } from './agents/provider-help';
import { MiraCentralSupportAgent } from './agents/support';
import { MiraCentralContextService } from './central-context.service';
import { CentralMarketplaceService } from './central-marketplace.service';
import { MiraCentralToolRegistryService } from './central-tool-registry.service';
import { MiraCentralRuntimeService } from './mira-central-runtime.service';
import {
  Business,
  BusinessSchema,
} from '../businesses/schemas/business.schema';
import {
  BusinessChannel,
  BusinessChannelSchema,
} from '../businesses/schemas/business-channel.schema';
import {
  CentralConversation,
  CentralConversationSchema,
} from './schemas/central-conversation.schema';
import {
  CentralMessage,
  CentralMessageSchema,
} from './schemas/central-message.schema';
import {
  CentralSupportIntake,
  CentralSupportIntakeSchema,
} from './schemas/central-support-intake.schema';
import {
  Service,
  ServiceSchema,
} from '../services/schemas/service.schema';
import { Member, MemberSchema } from '../users/schemas/member.schema';

@Module({
  imports: [
    LLMModule,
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
        name: Business.name,
        schema: BusinessSchema,
      },
      {
        name: BusinessChannel.name,
        schema: BusinessChannelSchema,
      },
      {
        name: Service.name,
        schema: ServiceSchema,
      },
      {
        name: Member.name,
        schema: MemberSchema,
      },
      {
        name: CentralSupportIntake.name,
        schema: CentralSupportIntakeSchema,
      },
    ]),
  ],
  providers: [
    MiraCentralContextService,
    CentralMarketplaceService,
    MiraCentralToolRegistryService,
    MiraCentralRuntimeService,
    MiraCentralManagerAgent,
    MiraCentralGuestDiscoveryAgent,
    MiraCentralBusinessSetupAgent,
    MiraCentralSupportAgent,
    MiraCentralProviderHelpAgent,
    MiraCentralFormatterAgent,
  ],
  exports: [MiraCentralRuntimeService, MongooseModule],
})
export class MiraCentralModule {}
