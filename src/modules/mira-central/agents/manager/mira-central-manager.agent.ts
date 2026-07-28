import { Injectable, Logger } from '@nestjs/common';
import type { LLMMessage } from '../../../ai/llm/llm.service';
import { LLMService } from '../../../ai/llm/llm.service';
import type { LLMUsage } from '../../../ai/llm/interfaces/llm-response.interface';
import {
  buildMiraCentralManagerPromptParts,
} from './mira-central-manager.prompt';
import type { MiraCentralAgentUsage } from '../shared/mira-central-agent.types';
import type {
  CentralConversationAIState,
  CentralFlow,
} from '../../schemas/central-conversation.schema';

type ManagerInput = {
  message: string;
  aiState?: CentralConversationAIState;
  displayName?: string;
};

export type MiraCentralManagerResult = {
  flow: CentralFlow;
  currentAgent: string;
  responseKey: string;
  draft: string;
  confidence: number;
  delegateTo?:
    | 'central_guest_discovery'
    | 'central_business_setup'
    | 'central_support'
    | 'central_provider_help';
  aiState: CentralConversationAIState;
  usage?: MiraCentralAgentUsage;
};

type ParsedManagerOutput = {
  flow?: unknown;
  delegateTo?: unknown;
  responseKey?: unknown;
  draft?: unknown;
  confidence?: unknown;
  userType?: unknown;
  accountType?: unknown;
  conversationStage?: unknown;
  lastIntent?: unknown;
};

@Injectable()
export class MiraCentralManagerAgent {
  private readonly logger = new Logger(MiraCentralManagerAgent.name);
  private static readonly MAX_COMPLETION_TOKENS = 700;

  constructor(private readonly llmService: LLMService) {}

  async handle(input: ManagerInput): Promise<MiraCentralManagerResult> {
    const previousState = input.aiState ?? {};
    const promptParts = buildMiraCentralManagerPromptParts(input);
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
        MiraCentralManagerAgent.MAX_COMPLETION_TOKENS,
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
        `Falling back to deterministic Central manager routing: ${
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
  ): Omit<MiraCentralManagerResult, 'usage'> {
    if (!parsed || typeof parsed !== 'object') {
      return this.buildFallbackResult(message, previousState);
    }

    const output = parsed as ParsedManagerOutput;
    const flow = this.normalizeFlow(output.flow, previousState.currentFlow);
    const delegateTo = this.normalizeDelegate(output.delegateTo, flow);
    const confidence = this.normalizeConfidence(output.confidence);
    const responseKey =
      this.asOptionalString(output.responseKey) ??
      this.resolveRouteResponseKey(flow, delegateTo);
    const draft =
      this.asOptionalString(output.draft) ??
      this.resolveDefaultDraft(flow, delegateTo);
    const userType =
      this.asOptionalString(output.userType) ??
      this.resolveUserType(flow, previousState.userType);
    const accountType =
      this.asOptionalString(output.accountType) ??
      this.resolveAccountType(flow, previousState.accountType);
    const conversationStage =
      this.asOptionalString(output.conversationStage) ??
      (flow === 'unknown' ? 'intro' : 'routing');
    const lastIntent =
      this.asOptionalString(output.lastIntent) ?? flow;

    return {
      flow,
      currentAgent: 'central_manager',
      responseKey,
      draft,
      ...(delegateTo ? { delegateTo } : {}),
      confidence,
      aiState: {
        ...previousState,
        currentFlow: flow,
        currentAgent: 'central_manager',
        userType,
        accountType: accountType ?? undefined,
        conversationStage,
        lastIntent,
        confidence,
        collectedSlots: this.toRecord(previousState.collectedSlots),
        missingSlots: previousState.missingSlots ?? [],
      },
    };
  }

  private buildFallbackResult(
    message: string,
    previousState: CentralConversationAIState,
  ): Omit<MiraCentralManagerResult, 'usage'> {
    const flow = this.resolveFlow(message, previousState.currentFlow);

    if (flow !== 'unknown') {
      return {
        flow,
        currentAgent: 'central_manager',
        responseKey: this.resolveRouteResponseKey(
          flow,
          this.resolveDelegate(flow),
        ),
        draft: '',
        delegateTo: this.resolveDelegate(flow),
        confidence: this.resolveFallbackConfidence(flow),
        aiState: {
          ...previousState,
          currentFlow: flow,
          currentAgent: 'central_manager',
          userType: this.resolveUserType(flow, previousState.userType),
          accountType: this.resolveAccountType(flow, previousState.accountType),
          conversationStage: 'routing',
          lastIntent: flow,
          confidence: this.resolveFallbackConfidence(flow),
          collectedSlots: this.toRecord(previousState.collectedSlots),
          missingSlots: previousState.missingSlots ?? [],
        },
      };
    }

    const outOfScope = this.looksClearlyOutOfScope(message);
    return {
      flow: 'unknown',
      currentAgent: 'central_manager',
      responseKey: outOfScope
        ? 'central.gateway.out_of_scope'
        : 'central.gateway.intro',
      confidence: outOfScope ? 0.7 : 0.45,
      draft: outOfScope
        ? "I'm here to help with finding services, Mira setup, or support related to Mira and participating businesses. If you want, I can help with that."
        : "Hi, I'm Mira. I can help you find the right barber or wellness place, explain how Mira works for a business owner or provider, or help with support. Tell me what you need.",
      aiState: {
        ...previousState,
        currentFlow: 'unknown',
        currentAgent: 'central_manager',
        userType: previousState.userType ?? 'unknown',
        accountType: previousState.accountType,
        conversationStage: outOfScope ? 'unsupported' : 'intro',
        lastIntent: 'unknown',
        confidence: outOfScope ? 0.7 : 0.45,
        collectedSlots: previousState.collectedSlots ?? {},
        missingSlots: [],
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

  private normalizeFlow(
    value: unknown,
    previous?: CentralFlow,
  ): CentralFlow {
    if (
      value === 'guest_marketplace' ||
      value === 'business_setup' ||
      value === 'support' ||
      value === 'provider_help' ||
      value === 'unknown'
    ) {
      return value;
    }

    if (
      previous &&
      [
        'guest_marketplace',
        'business_setup',
        'support',
        'provider_help',
      ].includes(previous)
    ) {
      return previous;
    }

    return 'unknown';
  }

  private normalizeDelegate(
    value: unknown,
    flow: CentralFlow,
  ):
    | 'central_guest_discovery'
    | 'central_business_setup'
    | 'central_support'
    | 'central_provider_help'
    | undefined {
    const delegate =
      value === 'central_guest_discovery' ||
      value === 'central_business_setup' ||
      value === 'central_support' ||
      value === 'central_provider_help'
        ? value
        : undefined;

    if (delegate) {
      return delegate;
    }

    return this.resolveDelegate(flow);
  }

  private normalizeConfidence(value: unknown): number {
    const numeric =
      typeof value === 'number'
        ? value
        : typeof value === 'string'
          ? Number(value)
          : NaN;

    if (!Number.isFinite(numeric)) {
      return 0.5;
    }

    return Math.max(0, Math.min(1, numeric));
  }

  private resolveRouteResponseKey(
    flow: CentralFlow,
    delegateTo?:
      | 'central_guest_discovery'
      | 'central_business_setup'
      | 'central_support'
      | 'central_provider_help',
  ): string {
    if (!delegateTo && flow === 'unknown') {
      return 'central.gateway.intro';
    }

    switch (flow) {
      case 'guest_marketplace':
        return 'central.route.guest_marketplace';
      case 'business_setup':
        return 'central.route.business_setup';
      case 'support':
        return 'central.route.support';
      case 'provider_help':
        return 'central.route.provider_help';
      default:
        return 'central.gateway.intro';
    }
  }

  private resolveDefaultDraft(
    flow: CentralFlow,
    delegateTo?:
      | 'central_guest_discovery'
      | 'central_business_setup'
      | 'central_support'
      | 'central_provider_help',
  ): string {
    if (delegateTo) {
      return '';
    }

    if (flow === 'unknown') {
      return "Hi, I'm Mira. I can help you find the right barber or wellness place, explain how Mira works for a business owner or provider, or help with support. Tell me what you need.";
    }

    return '';
  }

  private resolveDelegate(
    flow: CentralFlow,
  ):
    | 'central_guest_discovery'
    | 'central_business_setup'
    | 'central_support'
    | 'central_provider_help'
    | undefined {
    switch (flow) {
      case 'guest_marketplace':
        return 'central_guest_discovery';
      case 'business_setup':
        return 'central_business_setup';
      case 'support':
        return 'central_support';
      case 'provider_help':
        return 'central_provider_help';
      default:
        return undefined;
    }
  }

  private resolveUserType(
    flow: CentralFlow,
    previous?: string,
  ): string {
    if (flow === 'guest_marketplace') return 'guest';
    if (flow === 'business_setup') {
      return previous === 'provider_member' ? 'provider_member' : 'business_owner';
    }
    if (flow === 'provider_help') return 'provider_member';
    if (flow === 'support') return previous ?? 'support_requester';
    return previous ?? 'unknown';
  }

  private resolveAccountType(
    flow: CentralFlow,
    previous?: string,
  ): string | undefined {
    if (flow === 'guest_marketplace') return 'guest';
    if (flow === 'business_setup') {
      return previous === 'provider' ? 'provider' : 'business_owner';
    }
    if (flow === 'provider_help') return 'provider';
    return previous;
  }

  private resolveFallbackConfidence(flow: CentralFlow): number {
    switch (flow) {
      case 'guest_marketplace':
        return 0.82;
      case 'business_setup':
        return 0.86;
      case 'support':
        return 0.8;
      case 'provider_help':
        return 0.78;
      default:
        return 0.45;
    }
  }

  private resolveFlow(message: string, currentFlow?: CentralFlow): CentralFlow {
    const normalized = message.toLowerCase();

    if (this.includesAny(normalized, this.businessKeywords)) {
      return 'business_setup';
    }

    if (this.looksLikeProviderHelp(normalized)) {
      return 'provider_help';
    }

    if (this.looksLikeSupport(normalized)) {
      return 'support';
    }

    if (this.includesAny(normalized, this.guestKeywords)) {
      return 'guest_marketplace';
    }

    if (
      currentFlow &&
      [
        'guest_marketplace',
        'business_setup',
        'support',
        'provider_help',
      ].includes(currentFlow)
    ) {
      return currentFlow;
    }

    return 'unknown';
  }

  private looksClearlyOutOfScope(message: string): boolean {
    const normalized = message.toLowerCase();
    return this.includesAny(normalized, [
      'earth',
      'sun',
      'capital of',
      'president',
      'history',
      'physics',
      'math problem',
      'homework',
      'geography',
      'trivia',
    ]);
  }

  private looksLikeSupport(text: string): boolean {
    const explicitSupportSignals = [
      'not working',
      'broken',
      'error',
      'issue',
      'problem',
      'failed',
      'billing',
      'login',
      'payment issue',
      'cannot log',
      "can't log",
    ];

    if (this.includesAny(text, explicitSupportSignals)) {
      return true;
    }

    return (
      (text.includes('support') || text.includes('help')) &&
      (text.includes('account') ||
        text.includes('login') ||
        text.includes('billing') ||
        text.includes('message') ||
        text.includes('booking') ||
        text.includes('calendar') ||
        text.includes('payment'))
    );
  }

  private looksLikeProviderHelp(text: string): boolean {
    return this.includesAny(text, this.providerKeywords);
  }

  private includesAny(text: string, keywords: string[]): boolean {
    return keywords.some((keyword) => text.includes(keyword));
  }

  private toRecord(
    value: CentralConversationAIState['collectedSlots'],
  ): Record<string, unknown> {
    return value && typeof value === 'object' ? { ...value } : {};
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

  private readonly guestKeywords = [
    'book',
    'booking',
    'appointment',
    'haircut',
    'barber',
    'beard',
    'fade',
    'massage',
    'facial',
    'nails',
    'service',
    'available',
    'availability',
  ];

  private readonly businessKeywords = [
    'my business',
    'my shop',
    'for my business',
    'for my shop',
    'mira concierge',
    'what is mira',
    'tell me about mira',
    'how mira works',
    'how does mira work',
    'how can mira help',
    'how can mira help me',
    'how it works',
    'join mira',
    'interested in mira',
    'use mira',
    'solo barber',
    'independent barber',
    'why mira',
    'benefit from mira',
    'benefits of mira',
    'what can mira do',
    'concierge',
    'onboarding',
    'increase my value',
    'operations',
    'owner',
    'setup',
    'set up',
    'demo',
    'pricing',
    'subscription',
    'barbershop',
    'barber shop',
    'salon',
    'spa',
    'wellness studio',
  ];

  private readonly providerKeywords = [
    'team member',
    'staff',
    'my schedule',
    'my bookings',
    'my availability',
    'my clients',
    'provider dashboard',
    'provider account',
    'calendar sync',
    'dashboard issue',
    'schedule issue',
  ];
}
