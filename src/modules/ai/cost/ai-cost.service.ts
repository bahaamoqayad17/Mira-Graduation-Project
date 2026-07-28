import { Injectable, Logger } from '@nestjs/common';
import { Types } from 'mongoose';
import { LLMUsage } from '../llm/interfaces/llm-response.interface';
import type { ChatResponse } from '../agent-runtime';
import type { MiraModelUsageCall } from '../agents/mira/types/mira-agent.types';
import type { MessageAiUsage } from '../../messages/schemas/message.schema';

export type OpenRouterRate = {
  promptPerToken: number;
  completionPerToken: number;
  cacheReadPerToken?: number;
  cacheWritePerToken?: number;
};

export type BuildMessageAiUsageInput = {
  status?: 'success' | 'failed' | 'partial';
  triggeredByMessage?: Types.ObjectId;
  startedAt?: Date;
  finishedAt?: Date;
  durationMs?: number;
  usage?: ChatResponse['usage'];
  usageCalls?: MiraModelUsageCall[];
  toolCalls?: ChatResponse['toolCalls'];
};

const FALLBACK_OPENROUTER_PRICING_USD: Record<string, OpenRouterRate> = {
  'moonshotai/kimi-k2.6': {
    promptPerToken: 0.00000095,
    completionPerToken: 0.000004,
    cacheReadPerToken: 0.00000016,
  },
  'moonshotai/kimi-k2.7-code': {
    promptPerToken: 0.00000095,
    completionPerToken: 0.000004,
  },
  '~moonshotai/kimi-latest': {
    promptPerToken: 0.00000095,
    completionPerToken: 0.000004,
    cacheReadPerToken: 0.00000016,
  },
  'openai/gpt-5.4-nano': {
    promptPerToken: 0.0000002,
    completionPerToken: 0.00000125,
    cacheReadPerToken: 0.00000002,
  },
  'qwen/qwen3.6-flash': {
    promptPerToken: 0.0000001875,
    completionPerToken: 0.000001125,
  },
};

@Injectable()
export class AICostService {
  private readonly logger = new Logger(AICostService.name);
  private rates: Record<string, OpenRouterRate> = {
    ...FALLBACK_OPENROUTER_PRICING_USD,
  };

  async refreshRates(): Promise<void> {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/models');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      const models = data.data || [];

      const newRates: Record<string, OpenRouterRate> = {};
      for (const model of models) {
        if (model.id && model.pricing) {
          const prompt = this.parseRate(model.pricing.prompt);
          const completion = this.parseRate(model.pricing.completion);
          if (prompt !== undefined && completion !== undefined) {
            newRates[model.id] = {
              promptPerToken: prompt,
              completionPerToken: completion,
              cacheReadPerToken: this.parseRate(
                model.pricing.input_cache_read,
              ),
              cacheWritePerToken: this.parseRate(
                model.pricing.input_cache_write,
              ),
            };
          }
        }
      }
      this.rates = { ...FALLBACK_OPENROUTER_PRICING_USD, ...newRates };
      this.logger.log('AI cost rates refreshed from OpenRouter');
    } catch (error) {
      this.logger.error('Failed to refresh AI cost rates', error);
    }
  }

  calculateCost(modelId: string, usage: LLMUsage): number {
    const rate = this.rates[modelId];
    if (!rate) {
      this.logger.warn(`No pricing found for model ${modelId}, returning 0`);
      return 0;
    }

    const promptCost = usage.promptTokens * rate.promptPerToken;
    const completionCost = usage.completionTokens * rate.completionPerToken;

    return promptCost + completionCost;
  }

  buildMessageUsage(input: BuildMessageAiUsageInput): MessageAiUsage {
    const usageCalls = input.usageCalls ?? [];
    const calls = usageCalls.map((call) => {
      const estimatedCostUsd = call.model
        ? this.calculateCostForTokens(
            call.model,
            call.promptTokens,
            call.completionTokens,
          )
        : 0;

      return {
        agent: call.agent,
        phase: call.phase,
        provider: call.provider,
        model: call.model,
        startedAt: call.startedAt,
        finishedAt: call.finishedAt,
        promptTokens: call.promptTokens,
        completionTokens: call.completionTokens,
        totalTokens: call.totalTokens,
        estimatedCostUsd,
        durationMs: call.durationMs,
        finishReason: call.finishReason,
        status: call.status ?? 'success',
        error: call.error,
      };
    });

    const promptTokens =
      input.usage?.promptTokens ??
      calls.reduce((sum, call) => sum + (call.promptTokens ?? 0), 0);
    const completionTokens =
      input.usage?.completionTokens ??
      calls.reduce((sum, call) => sum + (call.completionTokens ?? 0), 0);
    const totalTokens =
      input.usage?.totalTokens ??
      calls.reduce((sum, call) => sum + (call.totalTokens ?? 0), 0);
    const estimatedCostUsd = this.roundUsd(
      calls.reduce((sum, call) => sum + (call.estimatedCostUsd ?? 0), 0),
    );
    const toolCalls = input.toolCalls ?? [];
    const tools = toolCalls.map((tool) => ({
      name: tool.name,
      success: this.extractToolSuccess(tool.result),
    }));

    return {
      status: input.status ?? 'success',
      triggeredByMessage: input.triggeredByMessage,
      startedAt: input.startedAt,
      finishedAt: input.finishedAt,
      durationMs:
        input.durationMs ??
        (input.startedAt && input.finishedAt
          ? input.finishedAt.getTime() - input.startedAt.getTime()
          : undefined),
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd,
      modelCallCount: calls.length,
      toolCallCount: tools.length,
      toolNames: tools.map((tool) => tool.name).filter(Boolean) as string[],
      calls,
      tools,
      pricing: {
        currency: 'USD',
        source: 'openrouter',
        calculatedAt: new Date(),
      },
    };
  }

  buildZeroUsage(
    input: Omit<BuildMessageAiUsageInput, 'usage' | 'usageCalls' | 'toolCalls'>,
  ): MessageAiUsage {
    return this.buildMessageUsage({
      ...input,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      usageCalls: [],
      toolCalls: [],
    });
  }

  private calculateCostForTokens(
    modelId: string,
    promptTokens: number,
    completionTokens: number,
  ): number {
    const rate = this.rates[modelId];
    if (!rate) {
      this.logger.warn(`No pricing found for model ${modelId}, returning 0`);
      return 0;
    }

    return this.roundUsd(
      promptTokens * rate.promptPerToken +
        completionTokens * rate.completionPerToken,
    );
  }

  private extractToolSuccess(result: unknown): boolean | undefined {
    if (!result || typeof result !== 'object' || Array.isArray(result)) {
      return undefined;
    }

    const success = (result as { success?: unknown }).success;
    return typeof success === 'boolean' ? success : undefined;
  }

  private parseRate(value: unknown): number | undefined {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : undefined;
    }

    return undefined;
  }

  private roundUsd(value: number): number {
    return Number(value.toFixed(12));
  }
}
