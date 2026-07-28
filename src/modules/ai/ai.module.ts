import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  KnowledgeBaseItem,
  KnowledgeBaseItemSchema,
} from './schemas/knowledge-base-item.schema';
import { AIService } from './ai.service';
import { AIController } from './ai.controller';
import { BusinessesModule } from '../businesses/businesses.module';
import { LLMModule } from './llm/llm.module';
import { ToolsModule } from './tools/tools.module';
import { ContextModule } from './context/context.module';
import { ConversationsModule } from '../conversations/conversations.module';
import { MessagesModule } from '../messages/messages.module';
import { CustomersModule } from '../customers/customers.module';
import { FeedbackModule } from '../feedback/feedback.module';
import { ConversationController } from './conversation/conversation.controller';
import { MemoryAgent } from './agents/memory';
import { VectorStyleModule } from './vector-style/vector-style.module';
import {
  AIBackgroundQueueService,
  BookingProviderRegistry,
  MiraAgentStateService,
  MiraBusinessInfoSpecialistAgent,
  MiraCentralSmsService,
  MiraConciergeOrchestratorService,
  MiraConversationService,
  MiraExistingBookingSpecialistAgent,
  MiraFormatterAgent,
  MiraNewBookingSpecialistAgent,
  MiraRouterAgent,
  MiraRunnerService,
  MiraSpecialistExecutionService,
  MiraToolRegistryService,
  MiraTraceService,
  MiraVoiceService,
  MiraWaitlistPaymentSpecialistAgent,
  NativeBookingProvider,
  SquareBookingProvider,
} from './agent-runtime';
import { AICostService } from './cost/ai-cost.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: KnowledgeBaseItem.name, schema: KnowledgeBaseItemSchema },
    ]),
    BusinessesModule,
    LLMModule,
    ToolsModule,
    ContextModule,
    ConversationsModule,
    MessagesModule,
    CustomersModule,
    FeedbackModule,
    VectorStyleModule,
  ],
  controllers: [AIController, ConversationController],
  providers: [
    AIService,
    MemoryAgent,
    NativeBookingProvider,
    SquareBookingProvider,
    BookingProviderRegistry,
    MiraCentralSmsService,
    MiraRouterAgent,
    MiraSpecialistExecutionService,
    MiraNewBookingSpecialistAgent,
    MiraExistingBookingSpecialistAgent,
    MiraBusinessInfoSpecialistAgent,
    MiraWaitlistPaymentSpecialistAgent,
    MiraConciergeOrchestratorService,
    MiraAgentStateService,
    MiraTraceService,
    MiraConversationService,
    MiraToolRegistryService,
    MiraFormatterAgent,
    MiraVoiceService,
    MiraRunnerService,
    AICostService,
    AIBackgroundQueueService,
  ],
  exports: [
    AIService,
    MiraCentralSmsService,
    MiraConversationService,
    MiraRunnerService,
    AICostService,
    LLMModule,
    ToolsModule,
    ContextModule,
  ],
})
export class AIModule {}
