import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OpenRouter as OpenRouterClient } from '@openrouter/sdk';
import { LLMMessage } from './interfaces/llm-message.interface';

export type LLMChatScope =
  | 'default'
  | 'manager'
  | 'router'
  | 'specialist'
  | 'specialist_new_booking'
  | 'formatter'
  | 'voice'
  | 'memory';

type OpenRouterReasoningEffort =
  | 'none'
  | 'minimal'
  | 'low'
  | 'medium'
  | 'high'
  | 'xhigh';

type LLMChatOptions = {
  reasoningEffort?: OpenRouterReasoningEffort;
};

type LLMScopeDefaults = {
  model?: string;
  routing?: 'price' | 'throughput' | 'latency';
  requireParameters?: boolean;
  allowFallbacks?: boolean;
  zdr?: boolean;
  cacheSystemPrompt?: boolean;
};

const SPECIALIST_NEW_BOOKING_PRIMARY_MODEL = 'moonshotai/kimi-k2.7-code';
const SPECIALIST_NEW_BOOKING_FALLBACK_MODEL = 'moonshotai/kimi-k2.6';

const DEFAULT_LLM_SCOPE_CONFIG: Record<LLMChatScope, LLMScopeDefaults> = {
  default: {
    model: 'moonshotai/kimi-k2.6',
    routing: 'throughput',
    requireParameters: false,
    allowFallbacks: false,
    zdr: true,
    cacheSystemPrompt: true,
  },
  manager: {
    model: 'moonshotai/kimi-k2.6',
    routing: 'latency',
    requireParameters: true,
    allowFallbacks: true,
    zdr: true,
    cacheSystemPrompt: true,
  },
  router: {
    model: 'openai/gpt-5.4-nano',
    routing: 'latency',
    requireParameters: true,
    allowFallbacks: false,
    zdr: false,
    cacheSystemPrompt: true,
  },
  specialist: {
    model: 'openai/gpt-5.4-nano',
    routing: 'latency',
    requireParameters: true,
    allowFallbacks: false,
    zdr: false,
    cacheSystemPrompt: true,
  },
  specialist_new_booking: {
    model: 'moonshotai/kimi-k2.7-code',
    routing: 'latency',
    requireParameters: true,
    allowFallbacks: false,
    zdr: false,
    cacheSystemPrompt: true,
  },
  formatter: {
    model: 'openai/gpt-5.4-nano',
    routing: 'latency',
    requireParameters: false,
    allowFallbacks: false,
    zdr: true,
    cacheSystemPrompt: true,
  },
  voice: {
    model: 'openai/gpt-5.4-nano',
    routing: 'latency',
    requireParameters: false,
    allowFallbacks: false,
    zdr: true,
    cacheSystemPrompt: true,
  },
  memory: {
    model: 'openai/gpt-5.4-nano',
    routing: 'throughput',
    requireParameters: false,
    allowFallbacks: false,
    zdr: true,
    cacheSystemPrompt: true,
  },
};

export type {
  LLMMessage,
  LLMAssistantMessage,
} from './interfaces/llm-message.interface';
import { LLMResponse, LLMUsage } from './interfaces/llm-response.interface';
import { MessageFormatter } from './utils/message-formatter';

@Injectable()
export class LLMService {
  private readonly logger = new Logger(LLMService.name);
  private readonly openrouterClient: Promise<OpenRouterClient>;
  private readonly openrouterApiKey: string;
  private readonly openrouterHttpReferer?: string;
  private readonly openrouterAppTitle?: string;
  private readonly openrouterMaxTokens: number;
  private readonly openrouterTemperature: number;

  constructor(private configService: ConfigService) {
    this.openrouterApiKey = this.getRequiredConfig('OPENROUTER_API_KEY');
    this.openrouterHttpReferer =
      this.configService.get<string>('OPENROUTER_HTTP_REFERER')?.trim() ||
      undefined;
    this.openrouterAppTitle =
      this.configService.get<string>('OPENROUTER_APP_TITLE')?.trim() ||
      undefined;
    this.openrouterClient = this.createOpenRouterClient(this.openrouterApiKey);
    this.openrouterMaxTokens = this.getNumericConfig(
      'OPENROUTER_MAX_TOKENS',
      2000,
    );
    this.openrouterTemperature = this.getNumericConfig(
      'OPENROUTER_TEMPERATURE',
      0.7,
    );
  }

  async chat(
    messages: LLMMessage[],
    tools?: any[],
    toolChoice:
      | 'auto'
      | 'required'
      | 'none'
      | { type: 'function'; function: { name: string } } = 'auto',
    maxCompletionTokens?: number,
    scope: LLMChatScope = 'default',
    options?: LLMChatOptions,
  ): Promise<LLMResponse> {
    return this.chatWithOpenRouter(
      messages,
      tools,
      toolChoice,
      maxCompletionTokens,
      scope,
      options,
    );
  }

  private async chatWithOpenRouter(
    messages: LLMMessage[],
    tools?: any[],
    toolChoice:
      | 'auto'
      | 'required'
      | 'none'
      | { type: 'function'; function: { name: string } } = 'auto',
    maxCompletionTokens?: number,
    scope: LLMChatScope = 'default',
    options?: LLMChatOptions,
  ): Promise<LLMResponse> {
    const client = await this.openrouterClient;

    try {
      const model = this.getOpenRouterModelForScope(scope);
      const startTime = Date.now();
      let usedModel = model;
      this.logger.log(
        `Calling openrouter API with model:${model} scope:${scope}`,
      );

      const request = this.buildOpenRouterRequest(
        messages,
        tools,
        toolChoice,
        maxCompletionTokens,
        scope,
        model,
        options,
      );

      let response: any;
      try {
        response = await this.sendOpenRouterChatRequest(client, request, scope);
      } catch (error) {
        if (!this.shouldFallbackSpecialistNewBooking(scope, model, error)) {
          throw error;
        }

        usedModel = SPECIALIST_NEW_BOOKING_FALLBACK_MODEL;
        this.logger.warn(
          `Primary specialist_new_booking model failed (${model}). Falling back to ${usedModel}.`,
        );
        const fallbackRequest = this.buildOpenRouterRequest(
          messages,
          tools,
          toolChoice,
          maxCompletionTokens,
          scope,
          usedModel,
          options,
        );
        response = await this.sendOpenRouterChatRequest(
          client,
          fallbackRequest,
          scope,
        );
      }

      const duration = Date.now() - startTime;
      this.logger.log(`openrouter API call completed in ${duration}ms`);

      const choice = response.choices[0];
      const message = choice.message;
      const toolCalls = message.toolCalls
        ?.map((tc, index) => {
          if (tc.type === 'function') {
            return {
              id: tc.id || `${tc.function.name}_${index}`,
              name: tc.function.name,
              arguments: this.normalizeToolArguments(tc.function.arguments),
            };
          }
          return null;
        })
        .filter((tc) => tc !== null);

      const usage: LLMUsage = {
        promptTokens: response.usage?.promptTokens || 0,
        completionTokens: response.usage?.completionTokens || 0,
        totalTokens: response.usage?.totalTokens || 0,
        model: usedModel,
        provider: 'openrouter',
        durationMs: duration,
      };

      const cachedTokens = response.usage?.promptTokensDetails?.cachedTokens;
      const cacheWriteTokens =
        response.usage?.promptTokensDetails?.cacheWriteTokens;
      const cacheDetails =
        cachedTokens || cacheWriteTokens
          ? `, cached: ${cachedTokens ?? 0}, cache write: ${
              cacheWriteTokens ?? 0
            }`
          : '';

      this.logger.log(
        `Token usage: ${usage.totalTokens} (prompt: ${usage.promptTokens}, completion: ${usage.completionTokens}${cacheDetails})`,
      );

      return {
        content: this.normalizeResponseContent(message.content),
        toolCalls,
        usage,
        finishReason: choice.finishReason as any,
      };
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.logger.error(
        `openrouter API error: ${message}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new Error(`openrouter API error: ${message}`);
    }
  }

  private buildOpenRouterRequest(
    messages: LLMMessage[],
    tools: any[] | undefined,
    toolChoice:
      | 'auto'
      | 'required'
      | 'none'
      | { type: 'function'; function: { name: string } },
    maxCompletionTokens: number | undefined,
    scope: LLMChatScope,
    model: string,
    options?: LLMChatOptions,
  ): Record<string, unknown> {
    const request: Record<string, unknown> = {
      model,
      messages: this.formatOpenRouterMessages(messages, scope, model),
      maxTokens: Number(maxCompletionTokens ?? this.openrouterMaxTokens),
    };

    if (this.shouldSendTemperature(model)) {
      request.temperature = Number(this.openrouterTemperature);
    }

    const reasoningEffort =
      options?.reasoningEffort ??
      this.getOpenRouterReasoningEffortForScope(scope);
    if (reasoningEffort) {
      request.reasoning = { effort: reasoningEffort };
    }

    if (tools?.length) {
      request.tools = tools;
      request.toolChoice = toolChoice ?? 'auto';
    }

    const providerPreferences = this.buildOpenRouterProviderPreferences(
      scope,
      model,
      tools,
    );
    if (providerPreferences) {
      request.provider = providerPreferences;
    }

    return request;
  }

  private shouldFallbackSpecialistNewBooking(
    scope: LLMChatScope,
    model: string,
    _error: unknown,
  ): boolean {
    return (
      scope === 'specialist_new_booking' &&
      model === SPECIALIST_NEW_BOOKING_PRIMARY_MODEL
    );
  }

  private async sendOpenRouterChatRequest(
    client: OpenRouterClient,
    request: Record<string, unknown>,
    scope: LLMChatScope,
  ): Promise<any> {
    const timeoutMs = this.getOpenRouterTimeoutMs(scope);
    const controller = new AbortController();
    const requestPromise = (async () => {
      try {
        return await client.chat.send(
          {
            chatRequest: request as any,
            xOpenRouterExperimentalMetadata: 'all',
          } as any,
          { fetchOptions: { signal: controller.signal } } as any,
        );
      } catch (error) {
        if (!this.isOpenRouterResponseValidationError(error)) {
          throw error;
        }

        this.logger.warn(
          `OpenRouter SDK validation failed for scope:${scope}. Falling back to raw HTTP request.`,
        );
        return this.sendOpenRouterRawChatRequest(request, controller.signal);
      }
    })();

    // If our timeout wins the race, the abort rejects the SDK promise later.
    // Attach a handler now so Node does not surface that rejection as uncaught.
    requestPromise.catch(() => undefined);

    if (!timeoutMs || timeoutMs <= 0) {
      return requestPromise;
    }

    let timeout: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        reject(new Error(`timed out after ${timeoutMs}ms`));
        try {
          controller.abort();
        } catch (abortError) {
          this.logger.warn(
            `OpenRouter abort raised after timeout for scope:${scope}. Continuing with fallback/timeout handling. ${this.getErrorMessage(
              abortError,
            )}`,
          );
        }
      }, timeoutMs);
    });

    try {
      return await Promise.race([requestPromise, timeoutPromise]);
    } catch (error) {
      if (this.isAbortOrTimeoutError(error)) {
        throw new Error(`timed out after ${timeoutMs}ms`);
      }
      throw error;
    } finally {
      if (timeout) {
        clearTimeout(timeout);
      }
    }
  }

  private isOpenRouterResponseValidationError(error: unknown): boolean {
    const message = this.getErrorMessage(error);
    return message.includes('Response validation failed');
  }

  private async sendOpenRouterRawChatRequest(
    request: Record<string, unknown>,
    signal: AbortSignal,
  ): Promise<any> {
    const response = await fetch(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.openrouterApiKey}`,
          'Content-Type': 'application/json',
          ...(this.openrouterHttpReferer
            ? { 'HTTP-Referer': this.openrouterHttpReferer }
            : {}),
          ...(this.openrouterAppTitle
            ? { 'X-Title': this.openrouterAppTitle }
            : {}),
        },
        body: JSON.stringify(this.toOpenRouterHttpRequest(request)),
        signal,
      },
    );

    const responseText = await response.text();
    if (!response.ok) {
      throw new Error(
        `OpenRouter HTTP ${response.status}: ${responseText.slice(0, 500)}`,
      );
    }

    let parsed: any;
    try {
      parsed = responseText ? JSON.parse(responseText) : {};
    } catch (error) {
      throw new Error(
        `OpenRouter raw response JSON parse failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return this.normalizeOpenRouterRawResponse(parsed, request);
  }

  private toOpenRouterHttpRequest(
    request: Record<string, unknown>,
  ): Record<string, unknown> {
    const payload: Record<string, unknown> = {
      model: request.model,
      messages: request.messages,
    };

    if (request.maxTokens !== undefined) {
      payload.max_tokens = request.maxTokens;
    }
    if (request.temperature !== undefined) {
      payload.temperature = request.temperature;
    }
    if (request.reasoning !== undefined) {
      payload.reasoning = request.reasoning;
    }
    if (request.tools !== undefined) {
      payload.tools = request.tools;
    }
    if (request.toolChoice !== undefined) {
      payload.tool_choice = request.toolChoice;
    }
    if (request.provider !== undefined) {
      payload.provider = this.toOpenRouterHttpProviderPreferences(
        request.provider,
      );
    }

    return payload;
  }

  private toOpenRouterHttpProviderPreferences(
    provider: unknown,
  ): Record<string, unknown> | undefined {
    if (!provider || typeof provider !== 'object' || Array.isArray(provider)) {
      return undefined;
    }

    const source = provider as Record<string, unknown>;
    const normalized: Record<string, unknown> = {};

    if (source.sort !== undefined) {
      normalized.sort = source.sort;
    }
    if (source.requireParameters !== undefined) {
      normalized.require_parameters = source.requireParameters;
    }
    if (source.allowFallbacks !== undefined) {
      normalized.allow_fallbacks = source.allowFallbacks;
    }
    if (source.zdr !== undefined) {
      normalized.zdr = source.zdr;
    }

    return Object.keys(normalized).length > 0 ? normalized : undefined;
  }

  private normalizeOpenRouterRawResponse(
    response: any,
    request: Record<string, unknown>,
  ): any {
    const choices = Array.isArray(response?.choices) ? response.choices : [];
    const normalizedChoices = choices.map((choice: any) => {
      const message = choice?.message ?? {};
      const toolCalls = Array.isArray(message?.tool_calls)
        ? message.tool_calls.map((toolCall: any) => ({
            id: toolCall?.id,
            type: toolCall?.type,
            function: toolCall?.function,
          }))
        : undefined;

      return {
        ...choice,
        finishReason: choice?.finish_reason,
        message: {
          ...message,
          content: message?.content ?? '',
          toolCalls,
        },
      };
    });

    return {
      ...response,
      choices: normalizedChoices,
      usage: {
        promptTokens: response?.usage?.prompt_tokens ?? 0,
        completionTokens: response?.usage?.completion_tokens ?? 0,
        totalTokens: response?.usage?.total_tokens ?? 0,
        promptTokensDetails: {
          cachedTokens:
            response?.usage?.prompt_tokens_details?.cached_tokens ?? 0,
          cacheWriteTokens:
            response?.usage?.prompt_tokens_details?.cache_write_tokens ?? 0,
        },
      },
      model: response?.model ?? request.model,
    };
  }

  private normalizeToolArguments(args: unknown): Record<string, unknown> {
    if (args && typeof args === 'object' && !Array.isArray(args)) {
      return args as Record<string, unknown>;
    }

    if (typeof args === 'string') {
      try {
        const parsed = JSON.parse(args) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
        return { value: parsed };
      } catch {
        return { raw: args };
      }
    }

    return {};
  }

  private normalizeResponseContent(content: unknown): string {
    if (typeof content === 'string') {
      return content;
    }

    if (Array.isArray(content)) {
      return content
        .map((part) => {
          if (typeof part === 'string') {
            return part;
          }
          if (
            part &&
            typeof part === 'object' &&
            'text' in part &&
            typeof (part as { text?: unknown }).text === 'string'
          ) {
            return (part as { text: string }).text;
          }
          return '';
        })
        .filter(Boolean)
        .join('');
    }

    if (content == null) {
      return '';
    }

    return String(content);
  }

  private shouldSendTemperature(model: string): boolean {
    const normalized = (model ?? '').trim().toLowerCase();
    if (!normalized) {
      return true;
    }

    return !normalized.startsWith('gpt-5') && !normalized.includes('/gpt-5');
  }

  private getOpenRouterModelForScope(scope: LLMChatScope): string {
    const scopedOverride = this.getOpenRouterScopedConfig(scope, 'MODEL');
    if (scopedOverride) {
      return scopedOverride;
    }

    const globalOverride = this.configService
      .get<string>('OPENROUTER_MODEL')
      ?.trim();
    if (globalOverride) {
      return globalOverride;
    }

    const defaultModel = DEFAULT_LLM_SCOPE_CONFIG[scope]?.model;
    if (defaultModel) {
      return defaultModel;
    }

    return 'moonshotai/kimi-k2.6';
  }

  private getOpenRouterReasoningEffortForScope(
    scope: LLMChatScope,
  ): OpenRouterReasoningEffort | undefined {
    const raw = this.getOpenRouterScopedConfig(scope, 'REASONING_EFFORT');
    if (!raw) {
      return undefined;
    }

    const normalized = raw.trim().toLowerCase();
    return this.isOpenRouterReasoningEffort(normalized)
      ? normalized
      : undefined;
  }

  private isOpenRouterReasoningEffort(
    value: string,
  ): value is OpenRouterReasoningEffort {
    return ['none', 'minimal', 'low', 'medium', 'high', 'xhigh'].includes(
      value,
    );
  }

  private buildOpenRouterProviderPreferences(
    scope: LLMChatScope,
    model: string,
    tools?: any[],
  ): Record<string, unknown> | undefined {
    const preferences: Record<string, unknown> = {};
    const scopeDefaults = this.getOpenRouterScopeDefaults(scope);
    const sort =
      this.getOpenRouterScopedConfig(scope, 'ROUTING') ||
      scopeDefaults?.routing;
    if (sort && ['price', 'throughput', 'latency'].includes(sort.trim())) {
      preferences.sort = sort.trim();
    }

    const requireParameters = this.getBooleanConfig(
      `OPENROUTER_${scope.toUpperCase()}_REQUIRE_PARAMETERS`,
      tools?.length ? true : scopeDefaults?.requireParameters,
    );
    if (requireParameters !== undefined) {
      preferences.requireParameters = requireParameters;
    }

    const allowFallbacks = this.getBooleanConfig(
      `OPENROUTER_${scope.toUpperCase()}_ALLOW_FALLBACKS`,
      this.getBooleanConfig(
        'OPENROUTER_ALLOW_FALLBACKS',
        scopeDefaults?.allowFallbacks,
      ),
    );
    if (allowFallbacks !== undefined) {
      preferences.allowFallbacks = allowFallbacks;
    }

    const zdr = this.getBooleanConfig(
      `OPENROUTER_${scope.toUpperCase()}_ZDR`,
      this.getBooleanConfig('OPENROUTER_ZDR', scopeDefaults?.zdr),
    );
    if (zdr !== undefined) {
      preferences.zdr = zdr;
    }

    return Object.keys(preferences).length > 0 ? preferences : undefined;
  }

  private formatOpenRouterMessages(
    messages: LLMMessage[],
    scope: LLMChatScope,
    model: string,
  ): Array<Record<string, unknown>> {
    const formatted = MessageFormatter.toOpenRouterFormat(messages) as Array<
      Record<string, unknown>
    >;

    if (!this.shouldMarkSystemPromptForCaching(scope, model)) {
      return formatted;
    }

    const firstSystemMessage = formatted.find(
      (message) =>
        message.role === 'system' &&
        typeof message.content === 'string' &&
        message.content.trim().length > 0,
    );
    if (!firstSystemMessage || typeof firstSystemMessage.content !== 'string') {
      return formatted;
    }

    firstSystemMessage.content = [
      {
        type: 'text',
        text: firstSystemMessage.content,
        cacheControl: { type: 'ephemeral' },
      },
    ];

    return formatted;
  }

  private shouldMarkSystemPromptForCaching(
    scope: LLMChatScope,
    model: string,
  ): boolean {
    const scopeDefaults = this.getOpenRouterScopeDefaults(scope);
    const cacheSystemPrompt = this.getBooleanConfig(
      `OPENROUTER_${scope.toUpperCase()}_CACHE_SYSTEM_PROMPT`,
      this.getBooleanConfig(
        'OPENROUTER_CACHE_SYSTEM_PROMPT',
        scopeDefaults?.cacheSystemPrompt,
      ),
    );

    return Boolean(
      cacheSystemPrompt && model.toLowerCase().includes('anthropic/'),
    );
  }

  private getOpenRouterScopeDefaults(
    scope: LLMChatScope,
  ): LLMScopeDefaults | undefined {
    return DEFAULT_LLM_SCOPE_CONFIG[scope];
  }

  private createOpenRouterClient(apiKey: string): Promise<OpenRouterClient> {
    return this.importOpenRouterSdk().then(
      ({ OpenRouter }) =>
        new OpenRouter({
          apiKey,
          httpReferer: this.openrouterHttpReferer,
          appTitle: this.openrouterAppTitle,
          timeoutMs: 0,
        }),
    );
  }

  private getOpenRouterTimeoutMs(scope: LLMChatScope): number {
    return this.getNumericConfig(
      `OPENROUTER_${scope.toUpperCase()}_TIMEOUT`,
      this.getNumericConfig('OPENROUTER_TIMEOUT', 30000),
    );
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }

    if (error && typeof error === 'object' && 'message' in error) {
      const message = (error as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }

    return String(error);
  }

  private isAbortOrTimeoutError(error: unknown): boolean {
    const name =
      error && typeof error === 'object' && 'name' in error
        ? String((error as { name?: unknown }).name)
        : '';
    const message = this.getErrorMessage(error).toLowerCase();
    return (
      name === 'AbortError' ||
      name === 'TimeoutError' ||
      message.includes('aborted') ||
      message.includes('timeout') ||
      message.includes('timed out')
    );
  }

  private async importOpenRouterSdk(): Promise<
    typeof import('@openrouter/sdk')
  > {
    const importer = new Function('specifier', 'return import(specifier)') as (
      specifier: string,
    ) => Promise<typeof import('@openrouter/sdk')>;

    return importer('@openrouter/sdk');
  }

  private getOpenRouterScopedConfig(
    scope: LLMChatScope,
    suffix: string,
  ): string | undefined {
    const scopedKey = `OPENROUTER_${scope.toUpperCase()}_${suffix}`;
    return this.configService.get<string>(scopedKey)?.trim() || undefined;
  }

  private getRequiredConfig(key: string): string {
    const value = this.configService.get<string>(key)?.trim();
    if (!value) {
      throw new Error(`${key} is required for OpenRouter LLM service`);
    }
    return value;
  }

  private getNumericConfig(key: string, fallback: number): number {
    const raw = this.configService.get<string | number>(key);
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      return raw;
    }

    if (typeof raw === 'string' && raw.trim()) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }

    return fallback;
  }

  private getBooleanConfig(
    key: string,
    fallback: boolean | undefined,
  ): boolean | undefined {
    const raw = this.configService.get<string | boolean>(key);
    if (typeof raw === 'boolean') {
      return raw;
    }
    if (typeof raw !== 'string' || !raw.trim()) {
      return fallback;
    }

    const normalized = raw.trim().toLowerCase();
    if (['1', 'true', 'yes', 'on'].includes(normalized)) {
      return true;
    }
    if (['0', 'false', 'no', 'off'].includes(normalized)) {
      return false;
    }
    return fallback;
  }

  private parseCsvConfig(key: string): string[] | undefined {
    const values = (this.configService.get<string>(key) || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    return values.length > 0 ? values : undefined;
  }
}
