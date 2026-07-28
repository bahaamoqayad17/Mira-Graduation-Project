import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../../llm/llm.service';
import { LLMService } from '../../../llm/llm.service';
import type { LLMChatScope } from '../../../llm/llm.service';
import { MessageFormatter } from '../../../llm/utils/message-formatter';
import type {
  MiraAgentContext,
  MiraModelUsageCall,
  MiraToolExecutionRecord,
} from '../types/mira-agent.types';
import { MiraTraceService } from '../../../agent-runtime/services/mira-trace.service';
import { MiraToolRegistryService } from '../../../agent-runtime/services/mira-tool-registry.service';

export type MiraSpecialistExecutionResult = {
  response: string;
  messages: LLMMessage[];
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  usageCalls: MiraModelUsageCall[];
  toolExecutions: MiraToolExecutionRecord[];
};

type MiraSpecialistExecutionParams = {
  agentName: string;
  systemPrompt: string;
  runtimePrompt: string;
  priorMessages: LLMMessage[];
  agentContext: MiraAgentContext;
  allowedToolNames: string[];
  llmScope?: LLMChatScope;
  maxTurns?: number;
  maxCompletionTokens?: number;
  stopAfterToolCall?: boolean;
};

@Injectable()
export class MiraSpecialistExecutionService {
  constructor(
    private readonly llmService: LLMService,
    private readonly traceService: MiraTraceService,
    private readonly toolRegistry: MiraToolRegistryService,
  ) {}

  async run(
    params: MiraSpecialistExecutionParams,
  ): Promise<MiraSpecialistExecutionResult> {
    const usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
    const usageCalls: MiraModelUsageCall[] = [];
    const toolExecutions: MiraToolExecutionRecord[] = [];
    const tools = this.toolRegistry.getToolsByNames(params.allowedToolNames);
    const toolDefinitions = tools.map((tool) => tool.definition);
    const messages: LLMMessage[] = [
      { role: 'system', content: params.systemPrompt },
      { role: 'system', content: params.runtimePrompt },
      ...params.priorMessages,
      { role: 'user', content: params.agentContext.request.message },
    ];

    let finalResponse = '';
    const maxTurns = Math.max(1, params.maxTurns ?? 3);

    for (let turn = 0; turn < maxTurns; turn++) {
      const turnStartedAt = new Date();
      const llmResponse = await this.llmService.chat(
        messages,
        toolDefinitions.length > 0 ? toolDefinitions : undefined,
        toolDefinitions.length > 0 ? 'auto' : 'none',
        params.maxCompletionTokens ??
          this.resolveCompletionTokenBudget(toolExecutions),
        params.llmScope ?? 'specialist',
        { reasoningEffort: 'minimal' },
      );
      const turnFinishedAt = new Date();

      usage.promptTokens += llmResponse.usage.promptTokens;
      usage.completionTokens += llmResponse.usage.completionTokens;
      usage.totalTokens += llmResponse.usage.totalTokens;
      usageCalls.push({
        agent: params.agentName,
        phase: `turn_${turn}`,
        provider: llmResponse.usage.provider,
        model: llmResponse.usage.model,
        startedAt: turnStartedAt,
        finishedAt: turnFinishedAt,
        promptTokens: llmResponse.usage.promptTokens,
        completionTokens: llmResponse.usage.completionTokens,
        totalTokens: llmResponse.usage.totalTokens,
        durationMs: llmResponse.usage.durationMs,
        finishReason: llmResponse.finishReason,
        status: 'success',
      });
      this.traceService.logManagerStep({
        specialist: params.agentName,
        turn,
        finishReason: llmResponse.finishReason,
        toolCalls: llmResponse.toolCalls?.map((tool) => tool.name) ?? [],
        promptTokens: llmResponse.usage.promptTokens,
        completionTokens: llmResponse.usage.completionTokens,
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
          continue;
        }

        const toolStartedAt = Date.now();
        const result = await tool.execute(
          toolCall.arguments,
          params.agentContext,
        );
        toolExecutions.push({
          name: toolCall.name,
          arguments: toolCall.arguments,
          result,
        });
        this.traceService.logToolExecution({
          specialist: params.agentName,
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

      if (params.stopAfterToolCall && toolExecutions.length > 0) {
        break;
      }
    }

    return {
      response: finalResponse,
      messages,
      usage,
      usageCalls,
      toolExecutions,
    };
  }

  private resolveCompletionTokenBudget(
    toolExecutions: MiraToolExecutionRecord[],
  ): number {
    return toolExecutions.some((tool) => tool.name === 'get_availability')
      ? 2200
      : 1400;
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
}
