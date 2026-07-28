import { Injectable, Logger } from '@nestjs/common';
import type { LLMMessage } from '../../../ai/llm/llm.service';
import { LLMService } from '../../../ai/llm/llm.service';
import type { LLMUsage } from '../../../ai/llm/interfaces/llm-response.interface';
import { MessageFormatter } from '../../../ai/llm/utils/message-formatter';
import type { CentralFlow } from '../../schemas/central-conversation.schema';
import type {
  MiraCentralAgentUsage,
  MiraCentralToolExecutionRecord,
} from '../shared/mira-central-agent.types';
import {
  buildMiraCentralFormatterPromptParts,
} from './mira-central-formatter.prompt';

export type MiraCentralFormatterInput = {
  flow: CentralFlow;
  responseKey: string;
  draft: string;
};

export type MiraCentralFormatterResult = {
  text: string;
  usage?: MiraCentralAgentUsage;
};

@Injectable()
export class MiraCentralFormatterAgent {
  private readonly logger = new Logger(MiraCentralFormatterAgent.name);
  private static readonly MAX_COMPLETION_TOKENS = 220;
  private static readonly MAX_TOOL_FINALIZATION_TOKENS = 700;

  constructor(private readonly llmService: LLMService) {}

  async format(
    input: MiraCentralFormatterInput,
  ): Promise<MiraCentralFormatterResult> {
    const startedAt = new Date();

    try {
      const promptParts = buildMiraCentralFormatterPromptParts(input);
      const messages: LLMMessage[] = [
        { role: 'system', content: promptParts.staticPrompt },
        { role: 'system', content: promptParts.runtimePrompt },
        { role: 'user', content: input.draft },
      ];

      const response = await this.llmService.chat(
        messages,
        undefined,
        'none',
        MiraCentralFormatterAgent.MAX_COMPLETION_TOKENS,
        'formatter',
        { reasoningEffort: 'none' },
      );
      const parsed = this.parseJson(response.content ?? '');
      const formattedText = this.finalizeText(
        this.asOptionalString(
          parsed && typeof parsed === 'object'
            ? (parsed as { text?: unknown }).text
            : undefined,
        ) ?? input.draft,
        input.flow,
      );

      return {
        text: formattedText,
        usage: this.buildUsage('prompt', response.usage, startedAt, new Date()),
      };
    } catch (error) {
      this.logger.warn(
        `Falling back to deterministic Central formatter: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return {
        text: this.finalizeText(input.draft, input.flow),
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

  async formatToolResult(
    messages: LLMMessage[],
    toolExecutions: MiraCentralToolExecutionRecord[],
    flow: CentralFlow,
  ): Promise<MiraCentralFormatterResult> {
    const startedAt = new Date();

    try {
      const compactMessages = this.buildToolFinalizationMessages(
        messages,
        toolExecutions,
      );
      const response = await this.llmService.chat(
        compactMessages,
        undefined,
        'none',
        MiraCentralFormatterAgent.MAX_TOOL_FINALIZATION_TOKENS,
        'formatter',
        { reasoningEffort: 'none' },
      );

      return {
        text: this.finalizeText(response.content?.trim() || '', flow),
        usage: this.buildUsage('prompt', response.usage, startedAt, new Date()),
      };
    } catch (error) {
      this.logger.warn(
        `Falling back to deterministic Central tool formatter: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return {
        text: '',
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

  private finalizeText(value: string, flow: CentralFlow): string {
    const text = this.normalizeText(value);

    if (!text) {
      return this.fallbackForFlow(flow);
    }

    const punctuated = /[.!?]$/.test(text) ? text : `${text}.`;
    if (punctuated.length <= 320) {
      return punctuated;
    }

    return `${punctuated.slice(0, 317).trimEnd()}...`;
  }

  private normalizeText(value: string): string {
    return (value ?? '').replace(/\s+/g, ' ').trim();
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

  private fallbackForFlow(flow: CentralFlow): string {
    switch (flow) {
      case 'guest_marketplace':
        return "I can help you find the right barber or wellness place. Tell me the service, area, and when you'd like to go.";
      case 'business_setup':
        return "I can help you explore Mira for your business. Tell me your business type, city, and business name.";
      case 'support':
        return "I can help with support. Tell me whether you're a guest, business owner, or provider, and what issue you're facing.";
      case 'provider_help':
        return 'I can help with provider-side questions. Tell me what you need help with and which business it is for.';
      default:
        return "Hi, I'm Mira. Tell me whether you want help finding a service, exploring Mira for your business, or getting support.";
    }
  }

  private buildToolFinalizationMessages(
    messages: LLMMessage[],
    toolExecutions: MiraCentralToolExecutionRecord[],
  ): LLMMessage[] {
    const recentConversation = messages
      .filter((message) => message.role !== 'system')
      .slice(-4)
      .map((message) => {
        const label = message.role === 'assistant' ? 'Assistant' : 'Guest';
        return `${label}: ${message.content}`;
      })
      .join('\n');
    const toolResults = toolExecutions
      .map(
        (execution) =>
          `Tool ${execution.name} arguments:\n${JSON.stringify(
            execution.arguments,
          )}\nTool ${execution.name} result:\n${MessageFormatter.formatToolResult(
            execution.name,
            execution.result,
          )}`,
      )
      .join('\n\n');

    return [
      {
        role: 'system',
        content: `
You are Mira Central's response formatter.
Your job is to turn the latest marketplace tool results into the final guest-facing SMS reply.

Use the recent conversation and tool results as the source of truth.
Do not call tools.
Do not mention tools, JSON, internal state, ranking, or hidden reasoning.
Do not invent businesses, providers, services, prices, locations, or availability.
Keep the response concise, warm, clear, and SMS-safe.
If there are exact matches, guide the guest directly.
If there are multiple strong options, summarize the best ones naturally.
If the user is broadly browsing businesses, list 2-4 real businesses from the results and invite the guest to narrow by service, location, budget, or provider.
If the tool results include a business contact number and the guest is ready to move forward with that business, tell them to text that number directly.
Do not call anything top rated, best, or most popular unless the results explicitly prove that.
If there are no strong matches, explain that simply and ask for the single best clarification.
Output plain text only.
        `.trim(),
      },
      {
        role: 'system',
        content: `Recent conversation:\n${recentConversation || 'None'}`,
      },
      {
        role: 'system',
        content: `Marketplace tool results:\n${toolResults || 'No tool results'}`,
      },
      {
        role: 'user',
        content:
          'Write the final guest-facing SMS reply now using only the conversation and tool results.',
      },
    ];
  }
}
