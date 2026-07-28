import { Injectable, Logger } from '@nestjs/common';
import type { LLMMessage } from '../../../ai/llm/llm.service';
import { LLMService } from '../../../ai/llm/llm.service';
import type { LLMUsage } from '../../../ai/llm/interfaces/llm-response.interface';
import type { CentralConversationAIState } from '../../schemas/central-conversation.schema';
import type {
  MiraCentralAgentUsage,
  MiraCentralSpecialistInput,
  MiraCentralSpecialistResult,
} from '../shared/mira-central-agent.types';
import {
  buildMiraCentralProviderHelpPromptParts,
} from './mira-central-provider-help.prompt';

type ParsedProviderHelpOutput = {
  responseKey?: unknown;
  draft?: unknown;
  confidence?: unknown;
  conversationStage?: unknown;
  supportStatus?: unknown;
  collectedSlots?: unknown;
  missingSlots?: unknown;
};

@Injectable()
export class MiraCentralProviderHelpAgent {
  private readonly logger = new Logger(MiraCentralProviderHelpAgent.name);
  private static readonly MAX_COMPLETION_TOKENS = 700;

  constructor(private readonly llmService: LLMService) {}

  handle(input: MiraCentralSpecialistInput): Promise<MiraCentralSpecialistResult> {
    return this.handlePromptDriven(input);
  }

  private async handlePromptDriven(
    input: MiraCentralSpecialistInput,
  ): Promise<MiraCentralSpecialistResult> {
    const previousState = input.aiState ?? {};
    const extractedHints = this.extractSlots(input.message);
    const promptParts = buildMiraCentralProviderHelpPromptParts({
      message: input.message,
      aiState: previousState,
      extractedHints,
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
        MiraCentralProviderHelpAgent.MAX_COMPLETION_TOKENS,
        'manager',
        { reasoningEffort: 'minimal' },
      );

      const parsed = this.parseJson(response.content ?? '');
      const normalized = this.normalizePromptResult(
        parsed,
        input.message,
        previousState,
      );

      return {
        ...normalized,
        usage: this.buildUsage('prompt', response.usage, startedAt, new Date()),
      };
    } catch (error) {
      this.logger.warn(
        `Falling back to deterministic Central provider help: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      const fallback = this.buildFallbackResult(input.message, previousState);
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

  private normalizePromptResult(
    parsed: unknown,
    message: string,
    previousState: CentralConversationAIState,
  ): Omit<MiraCentralSpecialistResult, 'usage'> {
    if (!parsed || typeof parsed !== 'object') {
      return this.buildFallbackResult(message, previousState);
    }

    const output = parsed as ParsedProviderHelpOutput;
    const existingSlots = this.toRecord(previousState.collectedSlots);
    const extractedHints = this.extractSlots(message);
    const modelSlots = this.normalizeCollectedSlots(output.collectedSlots);
    const collectedSlots = {
      ...existingSlots,
      ...extractedHints,
      ...modelSlots,
    };
    const missingSlots =
      this.normalizeMissingSlots(output.missingSlots) ??
      this.resolveMissingSlots(collectedSlots);
    const responseKey =
      this.asOptionalString(output.responseKey) ??
      this.resolveResponseKey(missingSlots);
    const draft =
      this.asOptionalString(output.draft) ??
      this.resolveDraft(collectedSlots, missingSlots, responseKey);
    const confidence =
      this.normalizeConfidence(output.confidence) ??
      (missingSlots.length === 0 ? 0.87 : 0.79);
    const conversationStage =
      this.asOptionalStage(output.conversationStage) ??
      (missingSlots.length === 0
        ? 'provider_help_ready'
        : 'provider_help_guidance');
    const supportStatus =
      this.asOptionalSupportStatus(output.supportStatus) ??
      (missingSlots.length === 0
        ? 'provider_context_ready'
        : 'provider_context_started');

    return {
      flow: 'provider_help',
      currentAgent: 'central_provider_help',
      responseKey,
      draft,
      confidence,
      aiState: {
        ...previousState,
        currentFlow: 'provider_help',
        currentAgent: 'central_provider_help',
        userType: 'provider_member',
        accountType: 'provider',
        conversationStage,
        supportStatus,
        lastIntent: 'provider_help',
        confidence,
        collectedSlots,
        missingSlots,
      },
    };
  }

  private buildFallbackResult(
    message: string,
    previousState: CentralConversationAIState,
  ): Omit<MiraCentralSpecialistResult, 'usage'> {
    const existingSlots = this.toRecord(previousState.collectedSlots);
    const extracted = this.extractSlots(message);
    const collectedSlots = { ...existingSlots, ...extracted };

    const missingSlots = this.resolveMissingSlots(collectedSlots);
    const responseKey = this.resolveResponseKey(missingSlots);
    const draft = this.resolveDraft(collectedSlots, missingSlots, responseKey);
    const confidence = missingSlots.length === 0 ? 0.87 : 0.79;

    return {
      flow: 'provider_help',
      currentAgent: 'central_provider_help',
      responseKey,
      draft,
      confidence,
      aiState: {
        ...previousState,
        currentFlow: 'provider_help',
        currentAgent: 'central_provider_help',
        userType: 'provider_member',
        accountType: 'provider',
        conversationStage:
          missingSlots.length === 0
            ? 'provider_help_ready'
            : 'provider_help_guidance',
        supportStatus:
          missingSlots.length === 0 ? 'provider_context_ready' : 'provider_context_started',
        lastIntent: 'provider_help',
        confidence,
        collectedSlots,
        missingSlots,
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
    return [
      !collectedSlots.providerTopic ? 'providerTopic' : null,
      !collectedSlots.businessName ? 'businessName' : null,
    ].filter((value): value is string => !!value);
  }

  private resolveResponseKey(missingSlots: string[]): string {
    if (missingSlots[0] === 'providerTopic') {
      return 'central.provider_help.ask.topic';
    }

    if (missingSlots[0] === 'businessName') {
      return 'central.provider_help.ask.business';
    }

    if (missingSlots.length === 0) {
      return 'central.provider_help.ready';
    }

    return 'central.provider_help.start';
  }

  private resolveDraft(
    collectedSlots: Record<string, unknown>,
    missingSlots: string[],
    responseKey: string,
  ): string {
    if (responseKey === 'central.provider_help.ask.topic') {
      return 'What do you need help with as a provider or team member? For example: schedule, bookings, availability, messages, account access, or calendar sync.';
    }

    if (responseKey === 'central.provider_help.ask.business') {
      return 'Got it. Which business is this for? Please send the business name.';
    }

    if (missingSlots.length === 0) {
      return `Thanks. I have a provider-side ${String(
        collectedSlots.providerTopic,
      )} issue for ${String(
        collectedSlots.businessName,
      )}. That's enough for me to guide the next provider-help step clearly.`;
    }

    return 'I can help with provider-side operational questions. Tell me what you need help with and which business it is for.';
  }

  private extractSlots(message: string): Record<string, unknown> {
    const normalized = message.toLowerCase();
    const businessNameMatch = message.match(
      /\b(?:for|at|with)\s+([a-zA-Z0-9][a-zA-Z0-9\s'&-]{1,50})/i,
    );

    const providerTopic = [
      'bookings',
      'availability',
      'messages',
      'account',
      'schedule',
      'clients',
      'calendar',
    ].find((keyword) => normalized.includes(keyword));

    return {
      ...(providerTopic ? { providerTopic } : {}),
      ...(businessNameMatch?.[1]
        ? { businessName: businessNameMatch[1].trim() }
        : {}),
      ...(
        ['urgent', 'asap', 'immediately'].find((keyword) =>
          normalized.includes(keyword),
        )
          ? {
              urgency: ['urgent', 'asap', 'immediately'].find((keyword) =>
                normalized.includes(keyword),
              ),
            }
          : {}),
    };
  }

  private normalizeCollectedSlots(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }

    const input = value as Record<string, unknown>;
    const slots: Record<string, unknown> = {};
    const allowedKeys = ['providerTopic', 'businessName', 'urgency'];

    for (const key of allowedKeys) {
      const normalized = this.asOptionalString(input[key]);
      if (!normalized) {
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

    const allowed = new Set(['providerTopic', 'businessName']);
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
  ): 'provider_help_guidance' | 'provider_help_ready' | undefined {
    return value === 'provider_help_guidance' ||
      value === 'provider_help_ready'
      ? value
      : undefined;
  }

  private asOptionalSupportStatus(
    value: unknown,
  ): 'provider_context_started' | 'provider_context_ready' | undefined {
    return value === 'provider_context_started' ||
      value === 'provider_context_ready'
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
