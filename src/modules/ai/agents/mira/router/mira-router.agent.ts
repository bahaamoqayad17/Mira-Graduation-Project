import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../../llm/llm.service';
import { LLMService } from '../../../llm/llm.service';
import type {
  MiraAgentContext,
  MiraRouteDecision,
  MiraSpecialistRoute,
} from '../types/mira-agent.types';
import { MiraTraceService } from '../../../agent-runtime/services/mira-trace.service';
import { buildMiraSharedRuntimePrompt } from '../shared/mira-shared-policy.prompt';
import { MIRA_ROUTER_PROMPT } from './mira-router.prompt';

@Injectable()
export class MiraRouterAgent {
  private static readonly ROUTER_HISTORY_WINDOW = 12;

  constructor(
    private readonly llmService: LLMService,
    private readonly traceService: MiraTraceService,
  ) {}

  async route(
    agentContext: MiraAgentContext,
    priorMessages: LLMMessage[],
  ): Promise<MiraRouteDecision> {
    const messages: LLMMessage[] = [
      { role: 'system', content: MIRA_ROUTER_PROMPT },
      { role: 'system', content: buildMiraSharedRuntimePrompt(agentContext) },
      ...priorMessages.slice(-MiraRouterAgent.ROUTER_HISTORY_WINDOW),
      { role: 'user', content: agentContext.request.message },
    ];

    const startedAt = new Date();
    const llmResponse = await this.llmService.chat(
      messages,
      undefined,
      'none',
      240,
      'router',
      { reasoningEffort: 'minimal' },
    );
    const finishedAt = new Date();
    this.traceService.logManagerStep({
      router: true,
      finishReason: llmResponse.finishReason,
      promptTokens: llmResponse.usage.promptTokens,
      completionTokens: llmResponse.usage.completionTokens,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
    });

    return this.parseRouteDecision(llmResponse.content ?? '');
  }

  private parseRouteDecision(raw: string): MiraRouteDecision {
    const trimmed = raw.trim();
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]) as Partial<MiraRouteDecision>;
        const route = this.normalizeRoute(parsed.route);
        if (route) {
          return {
            route,
            reason: String(parsed.reason ?? 'router_json'),
          };
        }
      } catch {
        // fall through
      }
    }

    const route = this.normalizeRoute(trimmed) ?? 'general_assistance';
    return {
      route,
      reason: 'router_fallback',
    };
  }

  private normalizeRoute(value?: string): MiraSpecialistRoute | undefined {
    switch ((value ?? '').trim().toLowerCase()) {
      case 'new_booking':
        return 'new_booking';
      case 'existing_booking':
        return 'existing_booking';
      case 'business_info':
        return 'business_info';
      case 'waitlist_payment':
        return 'waitlist_payment';
      case 'general_assistance':
        return 'general_assistance';
      default:
        return undefined;
    }
  }

}
