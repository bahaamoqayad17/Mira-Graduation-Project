import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../llm/llm.service';
import { Types } from 'mongoose';
import { ContextService } from '../../context/context.service';
import { MessagesService } from '../../../messages/messages.service';
import { MemoryAgent } from '../../agents/memory';
import type { ChatRequest } from '../conversation.types';
import type {
  MiraAgentContext,
  MiraAgentMemoryState,
  MiraManagerRunResult,
} from '../../agents/mira/types/mira-agent.types';
import { VectorStyleService } from '../../vector-style/vector-style.service';
import {
  KnowledgeVectorService,
  RetrievedKnowledgeChunk,
} from '../../vector-style/knowledge-vector.service';
import { BookingProviderRegistry } from '../providers/booking-provider.registry';
import { MiraAgentStateService } from './mira-agent-state.service';
import { MiraManagerAgent } from '../../agents/mira/mira-manager.agent';
import { MiraTraceService } from './mira-trace.service';
import { MiraVoiceService } from './mira-voice.service';
import { AIBackgroundQueueService } from './ai-background-queue.service';

@Injectable()
export class MiraRunnerService {
  private static readonly HISTORY_WINDOW = 12;

  constructor(
    private readonly contextService: ContextService,
    private readonly messagesService: MessagesService,
    private readonly memoryAgent: MemoryAgent,
    private readonly vectorStyleService: VectorStyleService,
    private readonly knowledgeVectorService: KnowledgeVectorService,
    private readonly providerRegistry: BookingProviderRegistry,
    private readonly stateService: MiraAgentStateService,
    private readonly managerAgent: MiraManagerAgent,
    private readonly voiceService: MiraVoiceService,
    private readonly backgroundQueue: AIBackgroundQueueService,
    private readonly traceService: MiraTraceService,
  ) {}

  async run(request: ChatRequest): Promise<MiraManagerRunResult> {
    const runStartedAt = Date.now();
    const [loadedBaseContext, history, loadedMemory] = await Promise.all([
      this.contextService.buildContext(
        request.businessId,
        request.customerId ?? undefined,
      ),
      this.loadHistory(request.conversationId),
      this.stateService.load(request.conversationId),
    ]);
    const baseContext = this.knowledgeVectorService.isRuntimeEnabled()
      ? this.withRetrievedKnowledge(
          loadedBaseContext,
          await this.knowledgeVectorService.retrieveRelevantKnowledge(
            request.businessId,
            request.message,
          ),
        )
      : loadedBaseContext;
    const provider = this.providerRegistry.getDescriptor(baseContext);
    const memory = loadedMemory ?? this.buildDefaultMemory(provider.kind);
    const effectiveMemory: MiraAgentMemoryState = {
      ...memory,
      introduced:
        memory.introduced === true ||
        history.some((message) => message.role === 'assistant'),
    };

    const agentContext: MiraAgentContext = {
      request,
      baseContext,
      aiSettings: baseContext.aiSettings,
      provider,
      memory: effectiveMemory,
    };

    this.traceService.logRunStart({
      businessId: request.businessId.toString(),
      customerId: request.customerId?.toString(),
      conversationId: request.conversationId?.toString(),
      provider: provider.kind,
      historyMessages: history.length,
      requestChars: request.message.length,
    });

    const managerStartedAt = Date.now();
    const managerResult = await this.managerAgent.run(agentContext, history);
    const managerDurationMs = Date.now() - managerStartedAt;
    const voiceStartedAt = Date.now();
    const voiceResult = await this.voiceService.rephrase({
      draftReply: managerResult.response,
      userMessage: request.message,
      businessId: request.businessId,
      context: baseContext,
      priorMessages: history,
      toolExecutions: managerResult.toolExecutions,
    });
    const voiceDurationMs = Date.now() - voiceStartedAt;
    const result: MiraManagerRunResult = {
      ...managerResult,
      response: voiceResult.response,
      usage: this.mergeUsage(managerResult.usage, voiceResult.usage),
      usageCalls: [
        ...(managerResult.usageCalls ?? []),
        ...(voiceResult.usageCalls ?? []),
      ],
      finalizedInRuntime: true,
    };

    if (
      baseContext.customer?._id &&
      this.shouldExtractSoftMemory(baseContext, request.message, result)
    ) {
      this.enqueueMemoryJob(
        request.message,
        result.response,
        baseContext,
        request.businessId,
      );
    }
    this.enqueueAnalyticsJob({
      provider: provider.kind,
      mode: result.memory.conversationMode || 'runtime',
      usage: result.usage,
      toolCount: result.toolExecutions.length,
      messageLength: request.message.length,
      responseLength: result.response.length,
    });
    this.enqueueCleanupJob(request.businessId);

    await this.stateService.save(request.conversationId, result.memory);

    this.traceService.logRunEnd({
      provider: provider.kind,
      toolCount: result.toolExecutions.length,
      totalTokens: result.usage.totalTokens,
      managerDurationMs,
      voiceDurationMs,
      totalDurationMs: Date.now() - runStartedAt,
      managerPromptTokens: managerResult.usage.promptTokens,
      managerCompletionTokens: managerResult.usage.completionTokens,
      voicePromptTokens: voiceResult.usage.promptTokens,
      voiceCompletionTokens: voiceResult.usage.completionTokens,
    });

    return result;
  }

  private async loadHistory(
    conversationId?: Types.ObjectId,
  ): Promise<LLMMessage[]> {
    if (!conversationId) return [];
    const rows = await this.messagesService.findLastMessages(
      conversationId,
      MiraRunnerService.HISTORY_WINDOW,
    );
    return rows.map((row) => ({
      role: row.direction === 'inbound' ? 'user' : 'assistant',
      content: row.content,
    }));
  }

  private buildDefaultMemory(
    providerKind: 'native' | 'square',
  ): MiraAgentMemoryState {
    return {
      schemaVersion: 'agent_runtime.v1',
      introduced: false,
      providerKind,
      conversationMode: 'discovery',
      updatedAt: new Date().toISOString(),
    };
  }

  private mergeUsage(
    a: { promptTokens: number; completionTokens: number; totalTokens: number },
    b: { promptTokens: number; completionTokens: number; totalTokens: number },
  ): { promptTokens: number; completionTokens: number; totalTokens: number } {
    return {
      promptTokens: a.promptTokens + b.promptTokens,
      completionTokens: a.completionTokens + b.completionTokens,
      totalTokens: a.totalTokens + b.totalTokens,
    };
  }

  private enqueueMemoryJob(
    userMessage: string,
    assistantMessage: string,
    context: Awaited<ReturnType<ContextService['buildContext']>>,
    businessId: Types.ObjectId,
  ): void {
    if (!this.isBackgroundQueueEnabled()) {
      void this.memoryAgent
        .extractAndSave(
          userMessage,
          assistantMessage,
          context,
          businessId,
          undefined,
        )
        .catch((err) =>
          this.traceService.logVoiceRewrite({
            memoryFallbackFailed: true,
            error: err instanceof Error ? err.message : String(err),
          }),
        );
      return;
    }

    this.backgroundQueue.enqueue(
      'runtime.memory.extractAndSave',
      async () => {
        await this.memoryAgent.extractAndSave(
          userMessage,
          assistantMessage,
          context,
          businessId,
          undefined,
        );
      },
      {
        priority: 1,
        maxAttempts: 3,
        dedupeKey: context.customer?._id
          ? `runtime-mem:${businessId.toString()}:${context.customer._id}:${(Date.now() / 1000) | 0}`
          : undefined,
      },
    );
  }

  private enqueueAnalyticsJob(event: {
    provider: string;
    mode: string;
    usage: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
    };
    toolCount: number;
    messageLength: number;
    responseLength: number;
  }): void {
    const payload = {
      provider: event.provider,
      mode: event.mode,
      totalTokens: event.usage.totalTokens,
      toolCount: event.toolCount,
      messageLength: event.messageLength,
      responseLength: event.responseLength,
    };

    if (!this.isBackgroundQueueEnabled()) {
      this.traceService.logRunEnd({ runtimeAnalytics: payload });
      return;
    }

    this.backgroundQueue.enqueue(
      'runtime.analytics.turn',
      async () => {
        this.traceService.logRunEnd({ runtimeAnalytics: payload });
      },
      { priority: 2, maxAttempts: 2 },
    );
  }

  private enqueueCleanupJob(businessId: Types.ObjectId): void {
    const minuteBucket = Math.floor(Date.now() / 60_000);
    if (!this.isBackgroundQueueEnabled()) {
      this.vectorStyleService.cleanupCaches();
      return;
    }

    this.backgroundQueue.enqueue(
      'runtime.cleanup.caches',
      async () => {
        this.vectorStyleService.cleanupCaches();
      },
      {
        priority: 3,
        maxAttempts: 1,
        dedupeKey: `runtime-cleanup:${businessId.toString()}:${minuteBucket}`,
      },
    );
  }

  private withRetrievedKnowledge(
    context: Awaited<ReturnType<ContextService['buildContext']>>,
    chunks: RetrievedKnowledgeChunk[],
  ): Awaited<ReturnType<ContextService['buildContext']>> {
    if (!chunks.length) {
      return {
        ...context,
        knowledgeBase: {
          faqs: [],
          policies: [],
          serviceInfo: [],
          custom: [],
        },
      };
    }

    const knowledgeBase = {
      faqs: [] as Array<{ title: string; content: string; tags?: string[] }>,
      policies: [] as Array<{
        title: string;
        content: string;
        tags?: string[];
      }>,
      serviceInfo: [] as Array<{
        title: string;
        content: string;
        tags?: string[];
      }>,
      custom: [] as Array<{ title: string; content: string; tags?: string[] }>,
    };

    for (const chunk of chunks) {
      const item = {
        title: chunk.title,
        content: chunk.content,
        tags: chunk.tags,
      };
      if (chunk.itemType === 'faq') {
        knowledgeBase.faqs.push(item);
      } else if (chunk.itemType === 'policy') {
        knowledgeBase.policies.push(item);
      } else if (chunk.itemType === 'service_info') {
        knowledgeBase.serviceInfo.push(item);
      } else {
        knowledgeBase.custom.push(item);
      }
    }

    return {
      ...context,
      knowledgeBase,
    };
  }

  private isBackgroundQueueEnabled(): boolean {
    return process.env.AI_BG_QUEUE_ENABLED !== 'false';
  }

  private shouldExtractSoftMemory(
    context: Awaited<ReturnType<ContextService['buildContext']>>,
    userMessage: string,
    result: MiraManagerRunResult,
  ): boolean {
    const successfulBookingAction = result.toolExecutions.some((execution) => {
      if (!execution.result?.success) return false;
      if (execution.name !== 'schedule_booking') return false;
      const action = String(execution.arguments?.action ?? '').trim();
      return action === 'schedule' || action === 'reschedule';
    });
    if (successfulBookingAction) {
      return true;
    }

    if (
      result.toolExecutions.some(
        (execution) => execution.name === 'get_availability',
      )
    ) {
      return false;
    }

    if (
      /\b(my usual|same as last time|same as before|same service|usually|normally|i prefer|preferably|after work|in the morning|in the afternoon|in the evening|weekends|weekdays)\b/i.test(
        userMessage,
      )
    ) {
      return true;
    }

    const mentionedServices = (context.services ?? []).filter((service) =>
      userMessage.toLowerCase().includes(service.name.toLowerCase()),
    );
    if (mentionedServices.length === 1) {
      return true;
    }

    return false;
  }
}
