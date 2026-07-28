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
  buildMiraCentralSupportPromptParts,
} from './mira-central-support.prompt';

type ParsedSupportOutput = {
  responseKey?: unknown;
  draft?: unknown;
  confidence?: unknown;
  conversationStage?: unknown;
  supportStatus?: unknown;
  accountType?: unknown;
  collectedSlots?: unknown;
  missingSlots?: unknown;
};

@Injectable()
export class MiraCentralSupportAgent {
  private readonly logger = new Logger(MiraCentralSupportAgent.name);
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
    const promptParts = buildMiraCentralSupportPromptParts({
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
        MiraCentralSupportAgent.MAX_COMPLETION_TOKENS,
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
        `Falling back to deterministic Central support: ${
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

    const output = parsed as ParsedSupportOutput;
    const existingSlots = this.toRecord(previousState.collectedSlots);
    const extractedHints = this.extractSlots(message);
    const modelSlots = this.normalizeCollectedSlots(output.collectedSlots);
    const collectedSlots = {
      ...existingSlots,
      ...extractedHints,
      ...modelSlots,
    };
    const accountType =
      this.normalizeAccountType(output.accountType) ??
      this.normalizeAccountType(collectedSlots.accountType) ??
      this.normalizeAccountType(previousState.accountType);
    if (accountType) {
      collectedSlots.accountType = accountType;
    }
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
      (missingSlots.length === 0 ? 0.88 : 0.8);
    const conversationStage =
      this.asOptionalStage(output.conversationStage) ??
      (missingSlots.length === 0 ? 'support_ready' : 'support_guidance');
    const supportStatus =
      this.asOptionalSupportStatus(output.supportStatus) ??
      (missingSlots.length === 0 ? 'triage_ready' : 'triage_started');

    return {
      flow: 'support',
      currentAgent: 'central_support',
      responseKey,
      draft,
      confidence,
      aiState: {
        ...previousState,
        currentFlow: 'support',
        currentAgent: 'central_support',
        userType: 'support_requester',
        accountType,
        conversationStage,
        supportStatus,
        lastIntent: 'support',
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
    const accountType =
      this.normalizeAccountType(collectedSlots.accountType) ??
      this.normalizeAccountType(previousState.accountType);
    if (accountType) {
      collectedSlots.accountType = accountType;
    }
    const missingSlots = this.resolveMissingSlots(collectedSlots);
    const responseKey = this.resolveResponseKey(missingSlots);
    const draft = this.resolveDraft(collectedSlots, missingSlots, responseKey);
    const confidence = missingSlots.length === 0 ? 0.88 : 0.8;

    return {
      flow: 'support',
      currentAgent: 'central_support',
      responseKey,
      draft,
      confidence,
      aiState: {
        ...previousState,
        currentFlow: 'support',
        currentAgent: 'central_support',
        userType: 'support_requester',
        accountType,
        conversationStage:
          missingSlots.length === 0 ? 'support_ready' : 'support_guidance',
        supportStatus:
          missingSlots.length === 0 ? 'triage_ready' : 'triage_started',
        lastIntent: 'support',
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
      !collectedSlots.accountType ? 'accountType' : null,
      !collectedSlots.issueType ? 'issueType' : null,
      !collectedSlots.issueSummary ? 'issueSummary' : null,
    ].filter((value): value is string => !!value);
  }

  private resolveResponseKey(missingSlots: string[]): string {
    if (missingSlots[0] === 'accountType') {
      return 'central.support.ask.account_type';
    }

    if (missingSlots[0] === 'issueType') {
      return 'central.support.ask.issue';
    }

    if (missingSlots[0] === 'issueSummary') {
      return 'central.support.ask.summary';
    }

    if (missingSlots.length === 0) {
      return 'central.support.ready';
    }

    return 'central.support.start';
  }

  private resolveDraft(
    collectedSlots: Record<string, unknown>,
    missingSlots: string[],
    responseKey: string,
  ): string {
    if (responseKey === 'central.support.ask.account_type') {
      return "I can help with that. Are you a guest, a business owner, or a provider/team member?";
    }

    if (responseKey === 'central.support.ask.issue') {
      return 'Got it. What issue do you need help with? For example: login, billing, booking, or something not working.';
    }

    if (responseKey === 'central.support.ask.summary') {
      return 'Please tell me in one short message what happened, what you expected, and what happened instead.';
    }

    if (missingSlots.length === 0) {
      return `Thanks. I have this as a ${String(
        collectedSlots.issueType,
      )} issue for a ${String(
        collectedSlots.accountType,
      )}. That's enough to guide the next support step.`;
    }

    return "I can help with support. Tell me whether you're a guest, a business owner, or a provider, and what issue you're facing.";
  }

  private extractSlots(message: string): Record<string, unknown> {
    const normalized = message.toLowerCase();

    const accountType = [
      'guest',
      'business owner',
      'owner',
      'provider',
      'team member',
      'staff',
    ].find((keyword) => normalized.includes(keyword));

    const issueType = ['login', 'billing', 'booking', 'calendar', 'sms', 'payment', 'support']
      .find((keyword) => normalized.includes(keyword));

    const urgency = ['urgent', 'asap', 'immediately'].find((keyword) =>
      normalized.includes(keyword),
    );

    return {
      ...(accountType
        ? {
            accountType:
              accountType === 'owner'
                ? 'business_owner'
                : accountType === 'team member' || accountType === 'staff'
                  ? 'provider'
                  : accountType.replace(' ', '_'),
          }
        : {}),
      ...(issueType ? { issueType } : {}),
      ...(message.trim().length > 24 ? { issueSummary: message.trim() } : {}),
      ...(urgency ? { urgency } : {}),
    };
  }

  private normalizeCollectedSlots(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }

    const input = value as Record<string, unknown>;
    const slots: Record<string, unknown> = {};

    const accountType = this.normalizeAccountType(input.accountType);
    if (accountType) {
      slots.accountType = accountType;
    }

    const issueType = this.asOptionalString(input.issueType);
    if (issueType) {
      slots.issueType = issueType;
    }

    const issueSummary = this.asOptionalString(input.issueSummary);
    if (issueSummary) {
      slots.issueSummary = issueSummary;
    }

    const urgency = this.asOptionalString(input.urgency);
    if (urgency) {
      slots.urgency = urgency;
    }

    return slots;
  }

  private normalizeMissingSlots(value: unknown): string[] | undefined {
    if (!Array.isArray(value)) {
      return undefined;
    }

    const allowed = new Set(['accountType', 'issueType', 'issueSummary']);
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

  private normalizeAccountType(value: unknown): string | undefined {
    const raw = this.asOptionalString(value)?.toLowerCase();
    if (!raw) {
      return undefined;
    }

    if (raw === 'owner' || raw === 'business owner') {
      return 'business_owner';
    }

    if (raw === 'team member' || raw === 'staff' || raw === 'provider_member') {
      return 'provider';
    }

    if (raw === 'guest' || raw === 'business_owner' || raw === 'provider') {
      return raw;
    }

    return raw.replace(/\s+/g, '_');
  }

  private asOptionalStage(
    value: unknown,
  ): 'support_guidance' | 'support_ready' | undefined {
    return value === 'support_guidance' || value === 'support_ready'
      ? value
      : undefined;
  }

  private asOptionalSupportStatus(
    value: unknown,
  ): 'triage_started' | 'triage_ready' | undefined {
    return value === 'triage_started' || value === 'triage_ready'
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
