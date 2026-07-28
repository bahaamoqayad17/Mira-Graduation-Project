import { Injectable, Logger } from '@nestjs/common';
import type { LLMMessage } from '../../../ai/llm/llm.service';
import { LLMService } from '../../../ai/llm/llm.service';
import type { LLMUsage } from '../../../ai/llm/interfaces/llm-response.interface';
import { MessageFormatter } from '../../../ai/llm/utils/message-formatter';
import { MiraCentralContextService } from '../../central-context.service';
import { MiraCentralToolRegistryService } from '../../central-tool-registry.service';
import type { CentralConversationAIState } from '../../schemas/central-conversation.schema';
import type {
  MiraCentralAgentContext,
  MiraCentralAgentUsage,
  MiraCentralSpecialistInput,
  MiraCentralSpecialistResult,
  MiraCentralTool,
  MiraCentralToolExecutionRecord,
} from '../shared/mira-central-agent.types';
import { MiraCentralFormatterAgent } from '../formatter';
import {
  buildMiraCentralGuestDiscoveryPromptParts,
  buildMiraCentralGuestMarketplaceResolutionPromptParts,
} from './mira-central-guest-discovery.prompt';

type ParsedGuestDiscoveryOutput = {
  responseKey?: unknown;
  draft?: unknown;
  confidence?: unknown;
  conversationStage?: unknown;
  collectedSlots?: unknown;
  missingSlots?: unknown;
};

@Injectable()
export class MiraCentralGuestDiscoveryAgent {
  private readonly logger = new Logger(MiraCentralGuestDiscoveryAgent.name);
  private static readonly MAX_COMPLETION_TOKENS = 700;
  private static readonly MAX_TOOL_TURNS = 3;
  private static readonly MAX_TOOL_COMPLETION_TOKENS = 1400;

  constructor(
    private readonly llmService: LLMService,
    private readonly contextService: MiraCentralContextService,
    private readonly toolRegistry: MiraCentralToolRegistryService,
    private readonly formatterAgent: MiraCentralFormatterAgent,
  ) {}

  async handle(
    input: MiraCentralSpecialistInput,
  ): Promise<MiraCentralSpecialistResult> {
    const baseResult = await this.handlePromptDriven(input);
    return this.maybeResolveMarketplaceContext(baseResult, input);
  }

  private async handlePromptDriven(
    input: MiraCentralSpecialistInput,
  ): Promise<MiraCentralSpecialistResult> {
    const previousState = input.aiState ?? {};
    const promptParts = buildMiraCentralGuestDiscoveryPromptParts({
      message: input.message,
      aiState: previousState,
    });
    const startedAt = new Date();

    try {
      const messages: LLMMessage[] = [
        { role: 'system', content: promptParts.staticPrompt },
        { role: 'system', content: promptParts.runtimePrompt },
        { role: 'user', content: input.message },
      ];

      const response = await this.llmService.chat(
        messages,
        undefined,
        'none',
        MiraCentralGuestDiscoveryAgent.MAX_COMPLETION_TOKENS,
        'manager',
        { reasoningEffort: 'minimal' },
      );

      const parsed = this.parseJson(response.content ?? '');
      const normalized = this.normalizePromptResult(parsed, previousState);

      return {
        ...normalized,
        usage: this.buildUsage('prompt', response.usage, startedAt, new Date()),
      };
    } catch (error) {
      this.logger.warn(
        `Falling back to generic Central guest discovery: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      const fallback = this.buildFallbackResult(previousState);
      return {
        ...fallback,
        usage: this.buildUsage(
          'fallback',
          {
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            model: 'fallback_rule_based',
            provider: 'internal',
            durationMs: 0,
          },
          startedAt,
          new Date(),
        ),
      };
    }
  }

  private async maybeResolveMarketplaceContext(
    result: MiraCentralSpecialistResult,
    input: MiraCentralSpecialistInput,
  ): Promise<MiraCentralSpecialistResult> {
    const missingSlots = result.aiState.missingSlots ?? [];
    if (missingSlots.length > 0) {
      return result;
    }

    try {
      const baseContext = await this.contextService.buildContext();
      const agentContext: MiraCentralAgentContext = {
        request: input,
        baseContext,
        memory: result.aiState,
      };
      const tools = this.toolRegistry.getGuestMarketplaceTools();
      const resolution = await this.runMarketplaceToolLoop(
        input.message,
        result,
        agentContext,
        tools,
      );
      return resolution;
    } catch (error) {
      this.logger.warn(
        `Falling back to prompt-driven Central marketplace resolution: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return result;
    }
  }

  private async runMarketplaceToolLoop(
    message: string,
    baseResult: MiraCentralSpecialistResult,
    agentContext: MiraCentralAgentContext,
    tools: MiraCentralTool[],
  ): Promise<MiraCentralSpecialistResult> {
    const promptParts = buildMiraCentralGuestMarketplaceResolutionPromptParts({
      message,
      aiState: baseResult.aiState,
      context: agentContext.baseContext,
      tools,
    });
    const messages: LLMMessage[] = [
      { role: 'system', content: promptParts.staticPrompt },
      { role: 'system', content: promptParts.runtimePrompt },
      { role: 'user', content: message },
    ];
    const toolExecutions: MiraCentralToolExecutionRecord[] = [];
    const additionalUsages: MiraCentralAgentUsage[] = [];
    let finalDraft = '';

    for (let turn = 0; turn < MiraCentralGuestDiscoveryAgent.MAX_TOOL_TURNS; turn++) {
      const turnStartedAt = new Date();
      const llmResponse = await this.llmService.chat(
        messages,
        tools.map((tool) => tool.definition),
        'auto',
        MiraCentralGuestDiscoveryAgent.MAX_TOOL_COMPLETION_TOKENS,
        'manager',
        { reasoningEffort: 'minimal' },
      );
      additionalUsages.push(
        this.buildUsage('prompt', llmResponse.usage, turnStartedAt, new Date()),
      );

      if (!llmResponse.toolCalls?.length) {
        finalDraft = llmResponse.content?.trim() || finalDraft;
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
        if (this.hasExecutedToolCall(toolExecutions, toolCall.name, toolCall.arguments)) {
          blockedDuplicateToolCall = true;
          continue;
        }

        const tool = tools.find(
          (candidate) => candidate.definition.function.name === toolCall.name,
        );
        if (!tool) {
          continue;
        }

        const result = await tool.execute(toolCall.arguments, agentContext);
        toolExecutions.push({
          name: toolCall.name,
          arguments: toolCall.arguments,
          result,
        });
        messages.push({
          role: 'system',
          content: `Tool ${toolCall.name} result:\n${MessageFormatter.formatToolResult(toolCall.name, result)}`,
        });
      }

      if (blockedDuplicateToolCall) {
        break;
      }
    }

    if (!finalDraft && toolExecutions.length > 0) {
      const formatterResult = await this.formatterAgent.formatToolResult(
        messages,
        toolExecutions,
        'guest_marketplace',
      );
      if (formatterResult.usage) {
        additionalUsages.push(formatterResult.usage);
      }
      finalDraft = formatterResult.text || finalDraft;
    }

    if (!finalDraft) {
      finalDraft = baseResult.draft;
    }

    const inferred = this.inferMarketplaceStateFromTools(baseResult, toolExecutions);
    const finishedAt = new Date();

    return {
      ...baseResult,
      responseKey: inferred.responseKey,
      draft: finalDraft || inferred.fallbackDraft || baseResult.draft,
      confidence: toolExecutions.length > 0 ? 0.9 : baseResult.confidence,
      toolCalls: toolExecutions.map((execution) => ({
        name: execution.name,
        arguments: execution.arguments,
        result:
          execution.result && typeof execution.result === 'object'
            ? {
                success: execution.result.success,
                data:
                  execution.result.success && execution.result.data
                    ? execution.result.data
                    : undefined,
                error:
                  !execution.result.success && execution.result.error
                    ? execution.result.error
                    : undefined,
              }
            : undefined,
        success: execution.result.success,
      })),
      usage: this.aggregateUsage(
        baseResult.usage,
        additionalUsages,
        finishedAt,
      ),
      aiState: {
        ...baseResult.aiState,
        currentAgent: 'central_guest_discovery',
        conversationStage: inferred.conversationStage,
        candidateBusinessIds: inferred.candidateBusinessIds,
        candidateProviderIds: inferred.candidateProviderIds,
        selectedBusinessId: inferred.selectedBusinessId,
        selectedProviderId: inferred.selectedProviderId,
        missingSlots: [],
      },
    };
  }

  private inferMarketplaceStateFromTools(
    baseResult: MiraCentralSpecialistResult,
    toolExecutions: MiraCentralToolExecutionRecord[],
  ): {
    responseKey: string;
    conversationStage: 'specific_target_ready' | 'recommendations_ready' | 'recommendation_retry';
    candidateBusinessIds: string[];
    candidateProviderIds: string[];
    selectedBusinessId?: string;
    selectedProviderId?: string;
    fallbackDraft?: string;
  } {
    const slots =
      baseResult.aiState.collectedSlots &&
      typeof baseResult.aiState.collectedSlots === 'object'
        ? (baseResult.aiState.collectedSlots as Record<string, unknown>)
        : {};
    const directBusinessRequest =
      typeof slots.targetBusinessName === 'string' && !!slots.targetBusinessName;
    const directProviderRequest =
      typeof slots.targetProviderName === 'string' && !!slots.targetProviderName;

    const businessSearch = [...toolExecutions]
      .reverse()
      .find((execution) => execution.name === 'search_marketplace_businesses')
      ?.result.data;
    const providerSearch = [...toolExecutions]
      .reverse()
      .find((execution) => execution.name === 'search_marketplace_providers')
      ?.result.data;
    const browseSearch = [...toolExecutions]
      .reverse()
      .find((execution) => execution.name === 'browse_marketplace_businesses')
      ?.result.data;
    const businessProfile = [...toolExecutions]
      .reverse()
      .find((execution) => execution.name === 'get_marketplace_business_profile')
      ?.result.data;
    const providerProfile = [...toolExecutions]
      .reverse()
      .find((execution) => execution.name === 'get_marketplace_provider_profile')
      ?.result.data;

    const candidates = this.readArray(businessSearch, 'candidates');
    const browsedBusinesses = this.readArray(browseSearch, 'businesses');
    const providers = this.readArray(providerSearch, 'providers');

    const candidateBusinessIds = [...candidates, ...browsedBusinesses]
      .map((candidate) => this.readString(candidate, 'businessId'))
      .filter((value): value is string => !!value);
    const candidateProviderIds = providers
      .map((provider) => this.readString(provider, 'memberId'))
      .filter((value): value is string => !!value);

    if (candidateBusinessIds.length === 0 && candidateProviderIds.length === 0) {
      return {
        responseKey: 'central.marketplace.no_matches',
        conversationStage: 'recommendation_retry',
        candidateBusinessIds: [],
        candidateProviderIds: [],
        fallbackDraft: `I couldn't find a strong match yet for ${String(
          slots.service ?? 'that service',
        )}${slots.location ? ` in ${String(slots.location)}` : ''}. If you want, send a nearby area, a different service wording, or a budget preference and I'll narrow it down.`,
      };
    }

    return {
      responseKey:
        directBusinessRequest || directProviderRequest
          ? 'central.marketplace.specific_match.ready'
          : 'central.marketplace.recommendations.ready',
      conversationStage:
        directBusinessRequest || directProviderRequest
          ? 'specific_target_ready'
          : 'recommendations_ready',
      candidateBusinessIds,
      candidateProviderIds,
      selectedBusinessId:
        this.readString(
          businessProfile as Record<string, unknown> | undefined,
          'businessId',
        ) ??
        this.readString(
          providerProfile as Record<string, unknown> | undefined,
          'businessId',
        ) ??
        candidateBusinessIds[0],
      selectedProviderId:
        this.readString(
          providerProfile as Record<string, unknown> | undefined,
          'memberId',
        ) ?? candidateProviderIds[0],
    };
  }

  private aggregateUsage(
    baseUsage: MiraCentralAgentUsage | undefined,
    additionalUsages: MiraCentralAgentUsage[],
    finishedAt: Date,
  ): MiraCentralAgentUsage | undefined {
    if (!baseUsage && additionalUsages.length === 0) {
      return undefined;
    }

    const promptTokens =
      (baseUsage?.promptTokens ?? 0) +
      additionalUsages.reduce((sum, usage) => sum + usage.promptTokens, 0);
    const completionTokens =
      (baseUsage?.completionTokens ?? 0) +
      additionalUsages.reduce((sum, usage) => sum + usage.completionTokens, 0);
    const totalTokens =
      (baseUsage?.totalTokens ?? 0) +
      additionalUsages.reduce((sum, usage) => sum + usage.totalTokens, 0);
    const durationMs =
      (baseUsage?.durationMs ?? 0) +
      additionalUsages.reduce((sum, usage) => sum + (usage.durationMs ?? 0), 0);

    return {
      mode: 'prompt',
      provider:
        additionalUsages[additionalUsages.length - 1]?.provider ??
        baseUsage?.provider,
      model:
        additionalUsages[additionalUsages.length - 1]?.model ?? baseUsage?.model,
      promptTokens,
      completionTokens,
      totalTokens,
      durationMs,
      startedAt: baseUsage?.startedAt ?? finishedAt,
      finishedAt,
    };
  }

  private hasExecutedToolCall(
    toolExecutions: MiraCentralToolExecutionRecord[],
    name: string,
    args: Record<string, unknown>,
  ): boolean {
    const serialized = JSON.stringify(args ?? {});
    return toolExecutions.some(
      (execution) =>
        execution.name === name &&
        JSON.stringify(execution.arguments ?? {}) === serialized,
    );
  }

  private readArray(value: unknown, key: string): Record<string, unknown>[] {
    if (!value || typeof value !== 'object') {
      return [];
    }

    const candidate = (value as Record<string, unknown>)[key];
    return Array.isArray(candidate)
      ? candidate.filter(
          (item): item is Record<string, unknown> =>
            !!item && typeof item === 'object' && !Array.isArray(item),
        )
      : [];
  }

  private readString(
    value: Record<string, unknown> | undefined,
    key: string,
  ): string | undefined {
    return value && typeof value[key] === 'string'
      ? String(value[key]).trim() || undefined
      : undefined;
  }

  private normalizePromptResult(
    parsed: unknown,
    previousState: CentralConversationAIState,
  ): Omit<MiraCentralSpecialistResult, 'usage'> {
    if (!parsed || typeof parsed !== 'object') {
      return this.buildFallbackResult(previousState);
    }

    const output = parsed as ParsedGuestDiscoveryOutput;
    const existingSlots = this.toRecord(previousState.collectedSlots);
    const modelSlots = this.normalizeCollectedSlots(output.collectedSlots);
    const collectedSlots = {
      ...existingSlots,
      ...modelSlots,
    };
    const missingSlots =
      this.normalizeMissingSlots(output.missingSlots) ??
      this.resolveMissingSlots(collectedSlots);
    const responseKey =
      this.asOptionalString(output.responseKey) ??
      this.resolveResponseKey(collectedSlots, missingSlots);
    const finalizedMissingSlots =
      responseKey === 'central.marketplace.browse.ready' ? [] : missingSlots;
    const draft =
      this.asOptionalString(output.draft) ??
      this.resolveDraft(collectedSlots, finalizedMissingSlots, responseKey);
    const confidence =
      this.normalizeConfidence(output.confidence) ??
      (finalizedMissingSlots.length === 0 ? 0.9 : 0.84);
    const conversationStage =
      this.asOptionalStage(output.conversationStage) ??
      ((collectedSlots.targetBusinessName || collectedSlots.targetProviderName)
        ? 'specific_target_ready'
        : finalizedMissingSlots.length === 0
          ? 'criteria_ready'
          : 'collecting_criteria');

    return {
      flow: 'guest_marketplace',
      currentAgent: 'central_guest_discovery',
      responseKey,
      draft,
      confidence,
      aiState: {
        ...previousState,
        currentFlow: 'guest_marketplace',
        currentAgent: 'central_guest_discovery',
        userType: 'guest',
        conversationStage,
        lastIntent: 'guest_marketplace',
        confidence,
        targetBusinessName:
          typeof collectedSlots.targetBusinessName === 'string'
            ? collectedSlots.targetBusinessName
            : previousState.targetBusinessName,
        targetProviderName:
          typeof collectedSlots.targetProviderName === 'string'
            ? collectedSlots.targetProviderName
            : previousState.targetProviderName,
        collectedSlots,
        missingSlots: finalizedMissingSlots,
      },
    };
  }

  private buildFallbackResult(
    previousState: CentralConversationAIState,
  ): Omit<MiraCentralSpecialistResult, 'usage'> {
    const existingSlots = this.toRecord(previousState.collectedSlots);
    const collectedSlots = { ...existingSlots };

    const missingSlots = this.resolveMissingSlots(collectedSlots);
    const responseKey = this.resolveResponseKey(collectedSlots, missingSlots);
    const finalizedMissingSlots = missingSlots;
    const draft = this.resolveDraft(
      collectedSlots,
      finalizedMissingSlots,
      responseKey,
    );
    const confidence = finalizedMissingSlots.length === 0 ? 0.9 : 0.84;

    return {
      flow: 'guest_marketplace',
      currentAgent: 'central_guest_discovery',
      responseKey,
      draft,
      confidence,
      aiState: {
        ...previousState,
        currentFlow: 'guest_marketplace',
        currentAgent: 'central_guest_discovery',
        userType: 'guest',
        conversationStage:
          (collectedSlots.targetBusinessName || collectedSlots.targetProviderName)
            ? 'specific_target_ready'
            : finalizedMissingSlots.length === 0
              ? 'criteria_ready'
              : 'collecting_criteria',
        lastIntent: 'guest_marketplace',
        confidence,
        targetBusinessName:
          typeof collectedSlots.targetBusinessName === 'string'
            ? collectedSlots.targetBusinessName
            : previousState.targetBusinessName,
        targetProviderName:
          typeof collectedSlots.targetProviderName === 'string'
            ? collectedSlots.targetProviderName
            : previousState.targetProviderName,
        collectedSlots,
        missingSlots: finalizedMissingSlots,
      },
    };
  }

  private buildUsage(
    mode: 'prompt' | 'fallback',
    usage: LLMUsage,
    startedAt: Date,
    finishedAt: Date,
  ): MiraCentralAgentUsage {
    return {
      mode,
      provider: usage.provider,
      model: usage.model,
      promptTokens: usage.promptTokens,
      completionTokens: usage.completionTokens,
      totalTokens: usage.totalTokens,
      durationMs:
        usage.durationMs ?? finishedAt.getTime() - startedAt.getTime(),
      startedAt,
      finishedAt,
    };
  }

  private resolveMissingSlots(collectedSlots: Record<string, unknown>): string[] {
    if (collectedSlots.targetBusinessName || collectedSlots.targetProviderName) {
      return [];
    }

    return [
      !collectedSlots.service ? 'service' : null,
      !collectedSlots.location ? 'location' : null,
      !collectedSlots.preferredTime ? 'preferredTime' : null,
    ].filter((value): value is string => !!value);
  }

  private resolveResponseKey(
    collectedSlots: Record<string, unknown>,
    missingSlots: string[],
  ): string {
    if (collectedSlots.targetBusinessName || collectedSlots.targetProviderName) {
      return 'central.marketplace.specific_target.ready';
    }

    if (Object.keys(collectedSlots).length === 0) {
      return 'central.marketplace.discovery.start';
    }

    if (missingSlots.length === 0) {
      return 'central.marketplace.ready';
    }

    if (missingSlots[0] === 'service') {
      return 'central.marketplace.ask.service';
    }

    if (missingSlots[0] === 'location') {
      return 'central.marketplace.ask.location';
    }

    if (missingSlots[0] === 'preferredTime') {
      return 'central.marketplace.ask.time';
    }

    return 'central.marketplace.discovery.start';
  }

  private resolveDraft(
    collectedSlots: Record<string, unknown>,
    missingSlots: string[],
    responseKey: string,
  ): string {
    if (responseKey === 'central.marketplace.browse.ready') {
      return "Absolutely. I can show you a few businesses on Mira right now, and then help you narrow by service, area, budget, or provider if you'd like.";
    }

    if (responseKey === 'central.marketplace.ask.service') {
      return !collectedSlots.service
        ? 'What service are you looking for? For example: haircut, beard trim, shave, massage, facial, or another wellness service.'
        : "I can help with that. Tell me what service you want, what area or city you're looking in, and when you'd like to go.";
    }

    if (responseKey === 'central.marketplace.ask.location') {
      return `Got it for ${String(
        collectedSlots.service,
      )}. What city or area should I search in?`;
    }

    if (responseKey === 'central.marketplace.ask.time') {
      return `Perfect. I have ${String(
        collectedSlots.service,
      )} in ${String(collectedSlots.location)}. When would you like to go?`;
    }

    if (responseKey === 'central.marketplace.specific_target.ready') {
      if (collectedSlots.targetProviderName && collectedSlots.targetBusinessName) {
        return `Got it. You want help with ${String(
          collectedSlots.targetProviderName,
        )} at ${String(
          collectedSlots.targetBusinessName,
        )}. I can look at that directly and guide you from there.`;
      }

      if (collectedSlots.targetProviderName) {
        return `Got it. You want help with ${String(
          collectedSlots.targetProviderName,
        )}. I can look at that provider directly and guide you from there.`;
      }

      return `Got it. You want help with ${String(
        collectedSlots.targetBusinessName,
      )}. I can look at that business directly and guide you from there.`;
    }

    if (missingSlots.length === 0) {
      const extras = [
        collectedSlots.budgetPreference
          ? `budget ${String(collectedSlots.budgetPreference)}`
          : null,
        collectedSlots.providerPreference
          ? `provider preference ${String(collectedSlots.providerPreference)}`
          : null,
        collectedSlots.businessTypePreference
          ? `business type ${String(collectedSlots.businessTypePreference)}`
          : null,
      ]
        .filter(Boolean)
        .join(', ');

      return `Got it. You're looking for ${String(
        collectedSlots.service,
      )} in ${String(collectedSlots.location)} ${String(
        collectedSlots.preferredTime,
      )}.${extras ? ` I also noted ${extras}.` : ''} I can start matching options from there.`;
    }

    return "I can help with that. Tell me what service you want, what area or city you're looking in, and when you'd like to go.";
  }

  private normalizeCollectedSlots(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }

    const input = value as Record<string, unknown>;
    const slots: Record<string, unknown> = {};
    const allowedKeys = [
      'service',
      'location',
      'preferredTime',
      'budgetPreference',
      'businessTypePreference',
      'providerPreference',
      'targetBusinessName',
      'targetProviderName',
    ];

    for (const key of allowedKeys) {
      const normalized = this.asOptionalString(input[key]);
      if (!normalized) {
        continue;
      }

      if (key === 'budgetPreference' && normalized === 'cheap') {
        slots[key] = 'budget';
        continue;
      }

      if (key === 'businessTypePreference' && normalized === 'barber shop') {
        slots[key] = 'barbershop';
        continue;
      }

      slots[key] = normalized;
    }

    return slots;
  }

  private normalizeMissingSlots(value: unknown): string[] | undefined {
    if (!Array.isArray(value)) {
      return undefined;
    }

    const allowed = new Set(['service', 'location', 'preferredTime']);
    return value
      .map((item) => this.asOptionalString(item))
      .filter((item): item is string => !!item && allowed.has(item));
  }

  private normalizeConfidence(value: unknown): number | undefined {
    const numeric =
      typeof value === 'number'
        ? value
        : typeof value === 'string'
          ? Number(value)
          : NaN;

    if (!Number.isFinite(numeric)) {
      return undefined;
    }

    return Math.max(0, Math.min(1, numeric));
  }

  private asOptionalStage(
    value: unknown,
  ): 'collecting_criteria' | 'criteria_ready' | 'specific_target_ready' | undefined {
    return value === 'collecting_criteria' ||
      value === 'criteria_ready' ||
      value === 'specific_target_ready'
      ? value
      : undefined;
  }

  private asOptionalString(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  }

  private parseJson(raw: string): unknown {
    const cleaned = raw.replace(/```json\s*|\s*```/g, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start >= 0 && end > start) {
        const candidate = cleaned.slice(start, end + 1);
        try {
          return JSON.parse(candidate);
        } catch {
          return null;
        }
      }
      return null;
    }
  }

  private toRecord(
    value: CentralConversationAIState['collectedSlots'],
  ): Record<string, unknown> {
    return value && typeof value === 'object' ? { ...value } : {};
  }
}
