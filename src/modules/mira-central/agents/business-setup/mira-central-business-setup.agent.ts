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
  buildMiraCentralBusinessSetupPromptParts,
} from './mira-central-business-setup.prompt';

type ParsedBusinessSetupOutput = {
  responseKey?: unknown;
  draft?: unknown;
  confidence?: unknown;
  conversationStage?: unknown;
  collectedSlots?: unknown;
  missingSlots?: unknown;
};

@Injectable()
export class MiraCentralBusinessSetupAgent {
  private readonly logger = new Logger(MiraCentralBusinessSetupAgent.name);
  private static readonly MAX_COMPLETION_TOKENS = 700;

  constructor(private readonly llmService: LLMService) {}

  handle(input: MiraCentralSpecialistInput): Promise<MiraCentralSpecialistResult> {
    return this.handlePromptDriven(input);
  }

  private async handlePromptDriven(
    input: MiraCentralSpecialistInput,
  ): Promise<MiraCentralSpecialistResult> {
    const previousState = input.aiState ?? {};
    const promptParts = buildMiraCentralBusinessSetupPromptParts({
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
        MiraCentralBusinessSetupAgent.MAX_COMPLETION_TOKENS,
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
        `Falling back to deterministic Central business setup: ${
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

    const output = parsed as ParsedBusinessSetupOutput;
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
      this.resolveResponseKey(missingSlots);
    const draft =
      this.asOptionalString(output.draft) ??
      this.resolveDraft(collectedSlots, missingSlots, responseKey);
    const confidence =
      this.normalizeConfidence(output.confidence) ??
      (missingSlots.length === 0 ? 0.9 : 0.84);
    const conversationStage =
      this.asOptionalStage(output.conversationStage) ??
      (missingSlots.length === 0
        ? 'business_guidance_ready'
        : 'business_guidance');

    return {
      flow: 'business_setup',
      currentAgent: 'central_business_setup',
      responseKey,
      draft,
      confidence,
      aiState: {
        ...previousState,
        currentFlow: 'business_setup',
        currentAgent: 'central_business_setup',
        userType:
          previousState.userType === 'provider_member'
            ? 'provider_member'
            : 'business_owner',
        accountType:
          previousState.accountType === 'provider'
            ? 'provider'
            : 'business_owner',
        conversationStage,
        lastIntent: 'business_setup',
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
    const confidence = missingSlots.length === 0 ? 0.9 : 0.84;

    return {
      flow: 'business_setup',
      currentAgent: 'central_business_setup',
      responseKey,
      draft,
      confidence,
      aiState: {
        ...previousState,
        currentFlow: 'business_setup',
        currentAgent: 'central_business_setup',
        userType:
          previousState.userType === 'provider_member'
            ? 'provider_member'
            : 'business_owner',
        accountType:
          previousState.accountType === 'provider'
            ? 'provider'
            : 'business_owner',
        conversationStage:
          missingSlots.length === 0
            ? 'business_guidance_ready'
            : 'business_guidance',
        lastIntent: 'business_setup',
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
      !collectedSlots.businessType ? 'businessType' : null,
      !collectedSlots.interest ? 'interest' : null,
    ].filter((value): value is string => !!value);
  }

  private resolveResponseKey(missingSlots: string[]): string {
    if (missingSlots[0] === 'businessType') {
      return 'central.business.ask.type';
    }

    if (missingSlots[0] === 'interest') {
      return 'central.business.ask.goal';
    }

    if (missingSlots.length === 0) {
      return 'central.business.ready';
    }

    return 'central.business.setup.start';
  }

  private resolveDraft(
    collectedSlots: Record<string, unknown>,
    missingSlots: string[],
    responseKey: string,
  ): string {
    if (responseKey === 'central.business.ask.type') {
      return 'What kind of business or solo practice is it? For example: barbershop, salon, spa, wellness studio, or independent barber.';
    }

    if (responseKey === 'central.business.ask.goal') {
      return 'What would you like to understand about Mira first? For example: how it works, pricing, onboarding, or how it helps the guest experience and daily operations.';
    }

    if (missingSlots.length === 0) {
      const cityLine = collectedSlots.city
        ? ` in ${String(collectedSlots.city)}`
        : '';
      const nameLine = collectedSlots.businessName
        ? ` for ${String(collectedSlots.businessName)}`
        : '';
      const teamSizeLine = collectedSlots.teamSize
        ? ` with a team of about ${String(collectedSlots.teamSize)}`
        : '';
      return `Thanks. I have ${String(
        collectedSlots.businessType,
      )}${cityLine}${nameLine}${teamSizeLine}, and I noted that you're interested in ${String(
        collectedSlots.interest,
      )}. I can guide you through how Mira fits that as an AI concierge and hospitality layer for the business, and what the next step looks like.`;
    }

    return 'I can help you understand how Mira works for your business or solo practice. Tell me what kind of business it is and what you want to understand first about Mira.';
  }

  private extractSlots(message: string): Record<string, unknown> {
    const normalized = message.toLowerCase();
    const cityMatch = message.match(
      /\b(?:in|near|around|at)\s+([a-zA-Z][a-zA-Z\s'-]{1,40})/i,
    );
    const businessNameMatch = message.match(
      /\b(?:called|named)\s+([a-zA-Z0-9][a-zA-Z0-9\s'&-]{1,50})/i,
    );
    const teamSizeMatch = message.match(/\b(\d{1,2})\s*(?:staff|team|barbers|providers)\b/i);

    const businessType = [
      'barbershop',
      'barber shop',
      'salon',
      'spa',
      'wellness studio',
      'wellness business',
      'wellness',
    ].find((keyword) => normalized.includes(keyword));

    const interest =
      ['pricing', 'demo', 'setup', 'onboarding'].find((keyword) =>
        normalized.includes(keyword),
      ) ??
      (normalized.includes('how mira works') ||
      normalized.includes('how does mira work') ||
      normalized.includes('how it works') ||
      normalized.includes('what is mira')
        ? 'how_mira_works'
        : undefined) ??
      (normalized.includes('operations') ||
      normalized.includes('operate') ||
      normalized.includes('workflow')
        ? 'operations'
        : undefined) ??
      (normalized.includes('value') ||
      normalized.includes('increase my value') ||
      normalized.includes('more clients') ||
      normalized.includes('grow')
        ? 'value'
        : undefined);

    return {
      ...(businessType
        ? {
            businessType:
              businessType === 'barber shop' ? 'barbershop' : businessType,
          }
        : {}),
      ...(cityMatch?.[1] ? { city: cityMatch[1].trim() } : {}),
      ...(businessNameMatch?.[1]
        ? { businessName: businessNameMatch[1].trim() }
        : {}),
      ...(teamSizeMatch?.[1] ? { teamSize: teamSizeMatch[1] } : {}),
      ...(interest ? { interest } : {}),
    };
  }

  private normalizeCollectedSlots(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }

    const input = value as Record<string, unknown>;
    const slots: Record<string, unknown> = {};
    const allowedKeys = [
      'businessType',
      'city',
      'businessName',
      'teamSize',
      'interest',
    ];

    for (const key of allowedKeys) {
      const normalized = this.asOptionalString(input[key]);
      if (!normalized) {
        continue;
      }

      if (key === 'businessType' && normalized === 'barber shop') {
        slots[key] = 'barbershop';
        continue;
      }

      if (key === 'interest' && normalized === 'onboard') {
        slots[key] = 'onboarding';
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

    const allowed = new Set(['businessType', 'interest']);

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
  ): 'business_guidance' | 'business_guidance_ready' | undefined {
    return value === 'business_guidance' ||
      value === 'business_guidance_ready'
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
