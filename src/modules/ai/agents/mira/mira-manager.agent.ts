import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../llm/llm.service';
import { LLMService } from '../../llm/llm.service';
import { MessageFormatter } from '../../llm/utils/message-formatter';
import type {
  MiraAgentContext,
  MiraAgentMemoryState,
  MiraModelUsageCall,
  MiraManagerRunResult,
  MiraToolExecutionRecord,
} from './types/mira-agent.types';
import { MiraTraceService } from '../../agent-runtime/services/mira-trace.service';
import { buildMiraManagerPromptParts } from './mira-manager.prompt';
import { MiraToolRegistryService } from '../../agent-runtime/services/mira-tool-registry.service';
import { MiraFormatterAgent } from './mira-formatter.agent';

@Injectable()
export class MiraManagerAgent {
  private static readonly MAX_TURNS = 3;
  private static readonly MAX_COMPLETION_TOKENS = 2400;
  private static readonly MAX_AVAILABILITY_COMPLETION_TOKENS = 2500;

  constructor(
    private readonly llmService: LLMService,
    private readonly traceService: MiraTraceService,
    private readonly toolRegistry: MiraToolRegistryService,
    private readonly formatterAgent: MiraFormatterAgent,
  ) {}

  async run(
    agentContext: MiraAgentContext,
    priorMessages: LLMMessage[],
  ): Promise<MiraManagerRunResult> {
    const tools = this.toolRegistry.getManagerTools();
    const promptBuildStartedAt = Date.now();
    const promptParts = buildMiraManagerPromptParts(agentContext, tools);
    const promptChars =
      promptParts.staticPrompt.length + promptParts.runtimePrompt.length;
    this.traceService.logManagerStep({
      phase: 'prompt_built',
      promptChars,
      staticPromptChars: promptParts.staticPrompt.length,
      runtimePromptChars: promptParts.runtimePrompt.length,
      historyMessages: priorMessages.length,
      toolCount: tools.length,
      startedAt: new Date(promptBuildStartedAt).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs: Date.now() - promptBuildStartedAt,
    });
    const messages: LLMMessage[] = [
      { role: 'system', content: promptParts.staticPrompt },
      { role: 'system', content: promptParts.runtimePrompt },
      ...priorMessages,
      { role: 'user', content: agentContext.request.message },
    ];

    const usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
    const usageCalls: MiraModelUsageCall[] = [];
    const toolExecutions: MiraToolExecutionRecord[] = [];
    let finalResponse = '';
    const hasPriorAssistantMessage = priorMessages.some(
      (message) => message.role === 'assistant',
    );
    const toolDefinitions = tools.map((tool) => tool.definition);

    for (let turn = 0; turn < MiraManagerAgent.MAX_TURNS; turn++) {
      const toolChoice = toolExecutions.length > 0 ? 'none' : 'auto';
      const maxCompletionTokens =
        this.resolveCompletionTokenBudget(toolExecutions);
      const turnStartedAt = Date.now();
      const turnStartedAtDate = new Date(turnStartedAt);
      let llmResponse = await this.llmService.chat(
        messages,
        toolDefinitions,
        toolChoice,
        maxCompletionTokens,
        'manager',
        { reasoningEffort: 'minimal' },
      );
      usage.promptTokens += llmResponse.usage.promptTokens;
      usage.completionTokens += llmResponse.usage.completionTokens;
      usage.totalTokens += llmResponse.usage.totalTokens;
      const turnFinishedAtDate = new Date();
      usageCalls.push(
        this.buildUsageCall(
          'manager',
          `turn_${turn}`,
          llmResponse,
          turnStartedAtDate,
          turnFinishedAtDate,
        ),
      );

      this.traceService.logManagerStep({
        turn,
        finishReason: llmResponse.finishReason,
        toolCalls: llmResponse.toolCalls?.map((tool) => tool.name) ?? [],
        promptTokens: llmResponse.usage.promptTokens,
        completionTokens: llmResponse.usage.completionTokens,
        completionBudget: maxCompletionTokens,
        startedAt: turnStartedAtDate.toISOString(),
        finishedAt: turnFinishedAtDate.toISOString(),
        durationMs: turnFinishedAtDate.getTime() - turnStartedAtDate.getTime(),
      });
      if (!llmResponse.toolCalls?.length) {
        finalResponse = llmResponse.content?.trim() || finalResponse;
        break;
      }

      if (llmResponse.content?.trim()) {
        messages.push({
          role: 'assistant',
          content: llmResponse.content.trim(),
        });
      }

      let blockedDuplicateToolCall = false;
      for (const toolCall of llmResponse.toolCalls) {
        const tool = tools.find(
          (candidate) => candidate.definition.function.name === toolCall.name,
        );
        if (!tool) {
          continue;
        }

        if (this.hasExecutedToolCall(toolExecutions, toolCall)) {
          blockedDuplicateToolCall = true;
          this.traceService.logManagerStep({
            duplicateToolCallBlocked: true,
            tool: toolCall.name,
          });
          continue;
        }

        const toolStartedAt = Date.now();
        const result = await tool.execute(toolCall.arguments, agentContext);
        toolExecutions.push({
          name: toolCall.name,
          arguments: toolCall.arguments,
          result,
        });
        this.traceService.logToolExecution({
          tool: toolCall.name,
          success: result.success,
          startedAt: new Date(toolStartedAt).toISOString(),
          finishedAt: new Date().toISOString(),
          durationMs: Date.now() - toolStartedAt,
        });

        messages.push({
          role: 'system',
          content: `Tool ${toolCall.name} result:\n${MessageFormatter.formatToolResult(toolCall.name, result)}`,
        });
      }

      if (blockedDuplicateToolCall) {
        break;
      }

      if (toolExecutions.length > 0) {
        break;
      }
    }

    if (!finalResponse && toolExecutions.length === 0) {
      const retryStartedAt = Date.now();
      this.traceService.logManagerStep({
        fallbackUsed: true,
        fallbackScope: 'manager_retry',
        toolCount: toolExecutions.length,
        startedAt: new Date(retryStartedAt).toISOString(),
      });

      const retryResponse = await this.llmService.chat(
        messages,
        toolDefinitions,
        'auto',
        MiraManagerAgent.MAX_COMPLETION_TOKENS,
        'manager',
        { reasoningEffort: 'minimal' },
      );

      usage.promptTokens += retryResponse.usage.promptTokens;
      usage.completionTokens += retryResponse.usage.completionTokens;
      usage.totalTokens += retryResponse.usage.totalTokens;
      const retryStartedAtDate = new Date(retryStartedAt);
      const retryFinishedAtDate = new Date();
      usageCalls.push(
        this.buildUsageCall(
          'manager',
          'manager_retry',
          retryResponse,
          retryStartedAtDate,
          retryFinishedAtDate,
        ),
      );

      this.traceService.logManagerStep({
        fallbackUsed: true,
        fallbackScope: 'manager_retry',
        finishReason: retryResponse.finishReason,
        toolCalls: retryResponse.toolCalls?.map((tool) => tool.name) ?? [],
        promptTokens: retryResponse.usage.promptTokens,
        completionTokens: retryResponse.usage.completionTokens,
        completionBudget: MiraManagerAgent.MAX_COMPLETION_TOKENS,
        startedAt: retryStartedAtDate.toISOString(),
        finishedAt: retryFinishedAtDate.toISOString(),
        durationMs:
          retryFinishedAtDate.getTime() - retryStartedAtDate.getTime(),
      });

      if (retryResponse.content?.trim()) {
        finalResponse = retryResponse.content.trim();
      }

      if (retryResponse.toolCalls?.length) {
        finalResponse = '';
        for (const toolCall of retryResponse.toolCalls) {
          const tool = tools.find(
            (candidate) => candidate.definition.function.name === toolCall.name,
          );
          if (!tool || this.hasExecutedToolCall(toolExecutions, toolCall)) {
            continue;
          }

          const toolStartedAt = Date.now();
          const result = await tool.execute(toolCall.arguments, agentContext);
          toolExecutions.push({
            name: toolCall.name,
            arguments: toolCall.arguments,
            result,
          });
          this.traceService.logToolExecution({
            tool: toolCall.name,
            success: result.success,
            startedAt: new Date(toolStartedAt).toISOString(),
            finishedAt: new Date().toISOString(),
            durationMs: Date.now() - toolStartedAt,
          });

          messages.push({
            role: 'system',
            content: `Tool ${toolCall.name} result:\n${MessageFormatter.formatToolResult(toolCall.name, result)}`,
          });
        }
      }
    }

    if (!finalResponse && toolExecutions.length > 0) {
      const formatterResult = await this.formatterAgent.formatToolResult(
        messages,
        toolExecutions,
      );
      usage.promptTokens += formatterResult.usage.promptTokens;
      usage.completionTokens += formatterResult.usage.completionTokens;
      usage.totalTokens += formatterResult.usage.totalTokens;
      usageCalls.push(...(formatterResult.usageCalls ?? []));
      finalResponse = formatterResult.response;
    }

    if (!finalResponse) {
      this.traceService.logManagerStep({
        fallbackUsed: true,
        fallbackScope: 'static_last_resort',
        toolCount: toolExecutions.length,
      });
      finalResponse =
        toolExecutions.length > 0
          ? 'I pulled together the latest details, but had trouble formatting the final response. Please send that once more.'
          : 'I had trouble completing that request. Please send that once more.';
    }

    this.traceService.logManagerResponse({
      toolCount: toolExecutions.length,
      responsePreview: this.previewText(finalResponse),
    });

    const isGuestCustomer = this.isGuestCustomer(
      agentContext.baseContext.customer?.name,
    );
    const inferredPendingAction = this.inferPendingAction(
      toolExecutions,
      isGuestCustomer,
    );

    const nextMemory: MiraAgentMemoryState = {
      ...agentContext.memory,
      schemaVersion: 'agent_runtime.v1',
      introduced:
        agentContext.memory.introduced === true ||
        hasPriorAssistantMessage ||
        !!finalResponse.trim(),
      providerKind: agentContext.provider.kind,
      conversationMode:
        this.inferConversationMode(toolExecutions) ??
        (isGuestCustomer ? 'onboarding' : undefined) ??
        agentContext.memory.conversationMode,
      pendingAction:
        inferredPendingAction !== undefined
          ? inferredPendingAction
          : (agentContext.memory.pendingAction ?? null),
      ...this.inferDiscussionState(agentContext, toolExecutions, finalResponse),
      lastToolNames: toolExecutions.map((tool) => tool.name),
      updatedAt: new Date().toISOString(),
    };

    return {
      response: finalResponse,
      usage,
      usageCalls,
      toolExecutions,
      memory: nextMemory,
    };
  }

  private buildUsageCall(
    agent: string,
    phase: string,
    response: Awaited<ReturnType<LLMService['chat']>>,
    startedAt?: Date,
    finishedAt?: Date,
  ): MiraModelUsageCall {
    return {
      agent,
      phase,
      provider: response.usage.provider,
      model: response.usage.model,
      startedAt,
      finishedAt,
      promptTokens: response.usage.promptTokens,
      completionTokens: response.usage.completionTokens,
      totalTokens: response.usage.totalTokens,
      durationMs: response.usage.durationMs,
      finishReason: response.finishReason,
      status: 'success',
    };
  }

  private inferConversationMode(
    toolExecutions: MiraToolExecutionRecord[],
  ): string | undefined {
    if (!toolExecutions.length) return undefined;
    const names = toolExecutions.map((tool) => tool.name);
    if (names.includes('schedule_booking')) return 'booking';
    if (names.includes('get_availability')) return 'availability';
    if (names.includes('update_customer_identity')) return 'onboarding';
    if (names.includes('check_payment_status')) return 'payment';
    if (names.includes('waitlist_management')) return 'waitlist';
    return 'assistance';
  }

  private isGuestCustomer(name?: string): boolean {
    const normalized = (name ?? '').trim().toLowerCase();
    return !normalized || normalized === 'guest';
  }

  private inferDiscussionState(
    agentContext: MiraAgentContext,
    toolExecutions: MiraToolExecutionRecord[],
    finalResponse: string,
  ): Pick<
    MiraAgentMemoryState,
    'lastServiceDiscussed' | 'lastServiceIdsDiscussed' | 'lastCategoryDiscussed'
  > {
    type ContextService = NonNullable<
      MiraAgentContext['baseContext']['services']
    >[number];
    const serviceById = new Map(
      (agentContext.baseContext.services ?? []).map((service) => [
        service._id,
        service,
      ]),
    );

    for (const execution of [...toolExecutions].reverse()) {
      const candidateIds = this.extractServiceIds(execution.arguments);
      const matchedServices = candidateIds
        .map((serviceId) => serviceById.get(serviceId))
        .filter((service): service is ContextService => !!service);
      if (matchedServices.length > 0) {
        const firstMatchedService = matchedServices[0];
        return {
          lastServiceDiscussed: matchedServices
            .map((service) => service.name)
            .join(' + '),
          lastServiceIdsDiscussed: matchedServices.map(
            (service) => service._id,
          ),
          lastCategoryDiscussed:
            matchedServices.length === 1
              ? (firstMatchedService?.category?.name ?? undefined)
              : agentContext.memory.lastCategoryDiscussed,
        };
      }
    }

    const matchedServices = this.findMentionedServices(
      `${agentContext.request.message}\n${finalResponse}`,
      agentContext,
    );
    if (matchedServices.length > 0) {
      const firstMatchedService = matchedServices[0];
      return {
        lastServiceDiscussed: matchedServices
          .map((service) => service.name)
          .join(' + '),
        lastServiceIdsDiscussed: matchedServices.map((service) => service._id),
        lastCategoryDiscussed:
          matchedServices.length === 1
            ? (firstMatchedService?.category?.name ?? undefined)
            : agentContext.memory.lastCategoryDiscussed,
      };
    }

    const matchedCategory = this.findUniqueMentionedCategory(
      `${agentContext.request.message}\n${finalResponse}`,
      agentContext,
    );
    if (matchedCategory) {
      return {
        lastServiceDiscussed: agentContext.memory.lastServiceDiscussed,
        lastServiceIdsDiscussed: agentContext.memory.lastServiceIdsDiscussed,
        lastCategoryDiscussed: matchedCategory.name,
      };
    }

    return {
      lastServiceDiscussed: agentContext.memory.lastServiceDiscussed,
      lastServiceIdsDiscussed: agentContext.memory.lastServiceIdsDiscussed,
      lastCategoryDiscussed: agentContext.memory.lastCategoryDiscussed,
    };
  }

  private extractServiceIds(args: Record<string, unknown>): string[] {
    const out: string[] = [];
    if (typeof args.serviceId === 'string' && args.serviceId.trim()) {
      out.push(args.serviceId.trim());
    }
    if (Array.isArray(args.serviceIds)) {
      out.push(
        ...args.serviceIds
          .filter((value): value is string => typeof value === 'string')
          .map((value) => value.trim())
          .filter(Boolean),
      );
    }
    return out;
  }

  private hasExecutedToolCall(
    toolExecutions: MiraToolExecutionRecord[],
    toolCall: { name: string; arguments: Record<string, unknown> },
  ): boolean {
    const currentSignature = this.buildToolCallSignature(
      toolCall.name,
      toolCall.arguments,
    );
    return toolExecutions.some(
      (execution) =>
        this.buildToolCallSignature(execution.name, execution.arguments) ===
        currentSignature,
    );
  }

  private buildToolCallSignature(
    name: string,
    args: Record<string, unknown>,
  ): string {
    return `${name}:${this.stableStringify(args)}`;
  }

  private stableStringify(value: unknown): string {
    if (Array.isArray(value)) {
      return `[${value.map((item) => this.stableStringify(item)).join(',')}]`;
    }

    if (value && typeof value === 'object') {
      const record = value as Record<string, unknown>;
      return `{${Object.keys(record)
        .sort()
        .map(
          (key) =>
            `${JSON.stringify(key)}:${this.stableStringify(record[key])}`,
        )
        .join(',')}}`;
    }

    return JSON.stringify(value);
  }

  private inferPendingAction(
    toolExecutions: MiraToolExecutionRecord[],
    isGuestCustomer: boolean,
  ): string | null | undefined {
    if (toolExecutions.length === 0) {
      return undefined;
    }

    for (const execution of [...toolExecutions].reverse()) {
      if (execution.name !== 'schedule_booking' || !execution.result?.success) {
        continue;
      }

      const data =
        execution.result.data &&
        typeof execution.result.data === 'object' &&
        !Array.isArray(execution.result.data)
          ? (execution.result.data as Record<string, unknown>)
          : undefined;

      if (data?.requiresSavedCardConfirmation === true) {
        return 'confirm_saved_card_charge';
      }

      if (data?.paymentRequired === true) {
        return 'complete_booking_payment';
      }

      return null;
    }

    for (const execution of [...toolExecutions].reverse()) {
      if (
        execution.name !== 'update_customer_identity' ||
        !execution.result?.success
      ) {
        continue;
      }

      const data =
        execution.result.data &&
        typeof execution.result.data === 'object' &&
        !Array.isArray(execution.result.data)
          ? (execution.result.data as Record<string, unknown>)
          : undefined;

      if (data?.identityComplete === true) {
        return null;
      }

      const missingFields = Array.isArray(data?.missingFields)
        ? data.missingFields
        : [];
      if (missingFields.length > 0) {
        return 'capture_customer_identity';
      }
    }

    return isGuestCustomer ? 'capture_customer_identity' : undefined;
  }

  private findMentionedServices(text: string, agentContext: MiraAgentContext) {
    const haystack = text.toLowerCase();
    return (agentContext.baseContext.services ?? []).filter((service) =>
      haystack.includes(service.name.toLowerCase()),
    );
  }

  private findUniqueMentionedCategory(
    text: string,
    agentContext: MiraAgentContext,
  ) {
    const haystack = text.toLowerCase();
    const matches = (agentContext.baseContext.categories ?? []).filter(
      (category) => haystack.includes(category.name.toLowerCase()),
    );
    return matches.length === 1 ? matches[0] : undefined;
  }

  private previewText(value: string): string {
    const normalized = (value ?? '').replace(/\s+/g, ' ').trim();
    return normalized.length > 240
      ? `${normalized.slice(0, 237)}...`
      : normalized;
  }

  private resolveCompletionTokenBudget(
    toolExecutions: MiraToolExecutionRecord[],
  ): number {
    return toolExecutions.some((tool) => tool.name === 'get_availability')
      ? MiraManagerAgent.MAX_AVAILABILITY_COMPLETION_TOKENS
      : MiraManagerAgent.MAX_COMPLETION_TOKENS;
  }
}
