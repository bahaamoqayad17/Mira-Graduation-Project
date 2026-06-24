import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type OpenRouterRate = {
  promptPerToken: number;
  completionPerToken: number;
  cacheReadPerToken?: number;
  cacheWritePerToken?: number;
  source: 'openrouter-live' | 'fallback';
};

type ParsedUsage = {
  provider: 'openrouter';
  model: string;
  scope: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cachedPromptTokens: number;
  cacheWriteTokens: number;
};

type TwilioPricing = {
  baseOutboundPerSegment: number;
  baseInboundPerSegment: number;
  carrierOutboundPerSegment: number;
  carrierInboundPerSegment: number;
};

type TwilioSenderType = 'toll-free' | 'long-code' | 'short-code';
type TwilioCarrier = 'att' | 'tmobile' | 'verizon' | 'uscellular' | 'other';

type OpenRouterModelRecord = {
  id?: unknown;
  pricing?: {
    prompt?: unknown;
    completion?: unknown;
    input_cache_read?: unknown;
    input_cache_write?: unknown;
  };
};

const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';

const FALLBACK_OPENROUTER_PRICING_USD: Record<string, OpenRouterRate> = {
  // OpenRouter /models values checked on 2026-05-10.
  'moonshotai/kimi-k2.6': {
    promptPerToken: 0.00000095,
    completionPerToken: 0.000004,
    cacheReadPerToken: 0.00000016,
    source: 'fallback',
  },
  '~moonshotai/kimi-latest': {
    promptPerToken: 0.00000095,
    completionPerToken: 0.000004,
    cacheReadPerToken: 0.00000016,
    source: 'fallback',
  },
  'openai/gpt-5.4-nano': {
    promptPerToken: 0.0000002,
    completionPerToken: 0.00000125,
    cacheReadPerToken: 0.00000002,
    source: 'fallback',
  },
};

const TWILIO_US_PRICING_USD: Record<
  TwilioSenderType,
  Record<TwilioCarrier, TwilioPricing>
> = {
  // Approximate US SMS segment rates. Keep carrier/sender assumptions visible in output.
  'toll-free': {
    att: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.0035,
      carrierInboundPerSegment: 0.0035,
    },
    tmobile: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.0045,
      carrierInboundPerSegment: 0.0025,
    },
    verizon: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.004,
      carrierInboundPerSegment: 0.0065,
    },
    uscellular: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.0045,
      carrierInboundPerSegment: 0.0025,
    },
    other: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.004,
      carrierInboundPerSegment: 0.01,
    },
  },
  'long-code': {
    att: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.0035,
      carrierInboundPerSegment: 0.0035,
    },
    tmobile: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.0045,
      carrierInboundPerSegment: 0.0025,
    },
    verizon: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.004,
      carrierInboundPerSegment: 0.0065,
    },
    uscellular: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.005,
      carrierInboundPerSegment: 0.0025,
    },
    other: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.004,
      carrierInboundPerSegment: 0.01,
    },
  },
  'short-code': {
    att: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.0035,
      carrierInboundPerSegment: 0.0035,
    },
    tmobile: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.0045,
      carrierInboundPerSegment: 0.0025,
    },
    verizon: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.004,
      carrierInboundPerSegment: 0.0065,
    },
    uscellular: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.0045,
      carrierInboundPerSegment: 0.01,
    },
    other: {
      baseOutboundPerSegment: 0.0083,
      baseInboundPerSegment: 0.0083,
      carrierOutboundPerSegment: 0.004,
      carrierInboundPerSegment: 0,
    },
  },
};

function getArgValue(name: string): string | undefined {
  const exactPrefix = `${name}=`;
  return process.argv
    .slice(2)
    .find((arg) => arg.startsWith(exactPrefix))
    ?.slice(exactPrefix.length)
    .trim();
}

function hasFlag(name: string): boolean {
  return process.argv.slice(2).includes(name);
}

function normalizeInput(value: string): string {
  return value.replace(/\r\n/g, '\n');
}

function readInput(): string {
  const explicitFilePath = getArgValue('--file');
  if (explicitFilePath === '-') {
    const stdin = readFileSync(0, 'utf8');
    if (!stdin.trim()) {
      throw new Error('No log input received from stdin.');
    }
    return normalizeInput(stdin);
  }

  const filePath =
    explicitFilePath ||
    resolve(process.cwd(), 'scripts', 'tmp', 'conversation.log');
  if (existsSync(filePath)) {
    return normalizeInput(readFileSync(filePath, 'utf8'));
  }

  if (explicitFilePath) {
    throw new Error(`File not found: ${filePath}`);
  }

  const stdin = readFileSync(0, 'utf8');
  if (!stdin.trim()) {
    throw new Error(
      `No log input found. Put the log at ${filePath}, pipe it through stdin, or pass --file=<path>.`,
    );
  }
  return normalizeInput(stdin);
}

function safeParseJsonLine(line: string): Record<string, unknown> | undefined {
  const trimmed = line.trim();
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function extractMessage(line: string): string | undefined {
  const record = safeParseJsonLine(line);
  if (record && typeof record.msg === 'string') {
    return record.msg;
  }

  const trimmed = line.trim();
  return trimmed || undefined;
}

function estimateSmsSegments(length: number): number {
  if (length <= 0) {
    return 0;
  }
  if (length <= 160) {
    return 1;
  }
  return Math.ceil(length / 153);
}

function formatUsd(value: number): string {
  return `$${value.toFixed(4)}`;
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value !== 'string' || !value.trim()) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

async function fetchOpenRouterPricing(): Promise<
  Record<string, OpenRouterRate>
> {
  if (hasFlag('--offline-pricing')) {
    return {};
  }

  try {
    const response = await fetch(OPENROUTER_MODELS_URL);
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }

    const payload = (await response.json()) as {
      data?: OpenRouterModelRecord[];
    };
    const rates: Record<string, OpenRouterRate> = {};

    for (const model of payload.data ?? []) {
      if (typeof model.id !== 'string' || !model.pricing) {
        continue;
      }

      const promptPerToken = toNumber(model.pricing.prompt);
      const completionPerToken = toNumber(model.pricing.completion);
      if (promptPerToken === undefined || completionPerToken === undefined) {
        continue;
      }

      rates[model.id] = {
        promptPerToken,
        completionPerToken,
        cacheReadPerToken: toNumber(model.pricing.input_cache_read),
        cacheWritePerToken: toNumber(model.pricing.input_cache_write),
        source: 'openrouter-live',
      };
    }

    return rates;
  } catch (error) {
    process.stderr.write(
      `OpenRouter pricing fetch failed; using fallback prices where available. ${
        error instanceof Error ? error.message : String(error)
      }\n`,
    );
    return {};
  }
}

function getModelRate(
  model: string,
  liveRates: Record<string, OpenRouterRate>,
): OpenRouterRate | undefined {
  return liveRates[model] ?? FALLBACK_OPENROUTER_PRICING_USD[model];
}

function parseOpenRouterCall(message: string):
  | {
      model: string;
      scope: string;
    }
  | undefined {
  const match = message.match(
    /Calling openrouter API with model:([^\s]+)\s+scope:([^\s]+)/i,
  );
  if (!match) {
    return undefined;
  }
  return { model: match[1], scope: match[2] };
}

function parseTokenUsage(message: string):
  | {
      totalTokens: number;
      promptTokens: number;
      completionTokens: number;
      cachedPromptTokens: number;
      cacheWriteTokens: number;
    }
  | undefined {
  const usageMatch = message.match(
    /Token usage:\s*(\d+)\s*\(prompt:\s*(\d+),\s*completion:\s*(\d+)(?:,\s*cached:\s*(\d+),\s*cache write:\s*(\d+))?\)/i,
  );
  if (!usageMatch) {
    return undefined;
  }

  return {
    totalTokens: Number(usageMatch[1]),
    promptTokens: Number(usageMatch[2]),
    completionTokens: Number(usageMatch[3]),
    cachedPromptTokens: Number(usageMatch[4] ?? 0),
    cacheWriteTokens: Number(usageMatch[5] ?? 0),
  };
}

function estimateOpenRouterCost(
  usage: ParsedUsage,
  rate: OpenRouterRate,
): {
  estimatedCost: number;
  promptCost: number;
  completionCost: number;
  cachedPromptCost: number;
  cacheWriteCost: number;
  billablePromptTokens: number;
} {
  const cachedPromptTokens = Math.min(
    usage.cachedPromptTokens,
    usage.promptTokens,
  );
  const cacheWriteTokens = Math.min(
    usage.cacheWriteTokens,
    usage.promptTokens - cachedPromptTokens,
  );
  const billablePromptTokens = Math.max(
    usage.promptTokens - cachedPromptTokens - cacheWriteTokens,
    0,
  );
  const promptCost = billablePromptTokens * rate.promptPerToken;
  const cachedPromptCost =
    cachedPromptTokens * (rate.cacheReadPerToken ?? rate.promptPerToken);
  const cacheWriteCost =
    cacheWriteTokens * (rate.cacheWritePerToken ?? rate.promptPerToken);
  const completionCost = usage.completionTokens * rate.completionPerToken;

  return {
    estimatedCost:
      promptCost + cachedPromptCost + cacheWriteCost + completionCost,
    promptCost,
    completionCost,
    cachedPromptCost,
    cacheWriteCost,
    billablePromptTokens,
  };
}

async function main(): Promise<void> {
  const raw = readInput();
  const lines = raw.split('\n');
  const senderType = (getArgValue('--twilio-sender')?.trim().toLowerCase() ||
    'toll-free') as TwilioSenderType;
  const carrier = (getArgValue('--twilio-carrier')?.trim().toLowerCase() ||
    'other') as TwilioCarrier;
  const includeFailedInbound = hasFlag('--include-failed-inbound');

  if (!(senderType in TWILIO_US_PRICING_USD)) {
    throw new Error(
      `Unsupported --twilio-sender value: ${senderType}. Use toll-free, long-code, or short-code.`,
    );
  }
  if (!(carrier in TWILIO_US_PRICING_USD[senderType])) {
    throw new Error(
      `Unsupported --twilio-carrier value: ${carrier}. Use att, tmobile, verizon, uscellular, or other.`,
    );
  }

  const openRouterUsages: ParsedUsage[] = [];
  const llmCallQueue: Array<{ model: string; scope: string }> = [];
  let inboundMessageCount = 0;
  let inboundCharCount = 0;
  let outboundMessageCount = 0;
  let outboundCharCount = 0;
  let failedInboundCount = 0;
  let inTwilioSendAttemptBlock = false;

  for (const line of lines) {
    const message = extractMessage(line);
    if (!message) {
      continue;
    }

    const openRouterCall = parseOpenRouterCall(message);
    if (openRouterCall) {
      llmCallQueue.push(openRouterCall);
      continue;
    }

    const usage = parseTokenUsage(message);
    if (usage) {
      const llmCall = llmCallQueue.shift();
      if (!llmCall) {
        continue;
      }

      openRouterUsages.push({
        provider: 'openrouter',
        model: llmCall.model,
        scope: llmCall.scope,
        ...usage,
      });
      continue;
    }

    if (
      message.includes('Webhook ack in') &&
      message.includes('async reply queued')
    ) {
      inboundMessageCount += 1;
      continue;
    }

    if (
      includeFailedInbound &&
      message.includes('Webhook error:') &&
      message.includes('/api/v1/webhooks/twilio/sms')
    ) {
      failedInboundCount += 1;
      inboundMessageCount += 1;
      continue;
    }

    if (message.startsWith('[RunStart]')) {
      const requestCharsMatch = message.match(/"requestChars":(\d+)/);
      if (requestCharsMatch) {
        inboundCharCount += Number(requestCharsMatch[1]);
      }
      continue;
    }

    if (line.includes('[TwilioService] SMS send attempt')) {
      inTwilioSendAttemptBlock = true;
      outboundMessageCount += 1;
      continue;
    }

    if (inTwilioSendAttemptBlock) {
      const bodyLengthMatch = line.match(/bodyLength:\s*(\d+)/);
      if (bodyLengthMatch) {
        outboundCharCount += Number(bodyLengthMatch[1]);
      }
      if (line.trim() === '}') {
        inTwilioSendAttemptBlock = false;
      }
    }
  }

  const liveRates = await fetchOpenRouterPricing();
  const openRouterCostByModel = new Map<
    string,
    {
      callsCount: number;
      promptTokens: number;
      billablePromptTokens: number;
      cachedPromptTokens: number;
      cacheWriteTokens: number;
      completionTokens: number;
      estimatedCost: number;
      pricingSource: OpenRouterRate['source'];
      promptPerMillion: number;
      completionPerMillion: number;
      cacheReadPerMillion?: number;
      cacheWritePerMillion?: number;
    }
  >();

  let unknownOpenRouterModels = 0;
  let totalOpenRouterCost = 0;

  for (const usage of openRouterUsages) {
    const rate = getModelRate(usage.model, liveRates);
    if (!rate) {
      unknownOpenRouterModels += 1;
      continue;
    }

    const estimated = estimateOpenRouterCost(usage, rate);
    totalOpenRouterCost += estimated.estimatedCost;

    const current = openRouterCostByModel.get(usage.model) ?? {
      callsCount: 0,
      promptTokens: 0,
      billablePromptTokens: 0,
      cachedPromptTokens: 0,
      cacheWriteTokens: 0,
      completionTokens: 0,
      estimatedCost: 0,
      pricingSource: rate.source,
      promptPerMillion: rate.promptPerToken * 1_000_000,
      completionPerMillion: rate.completionPerToken * 1_000_000,
      cacheReadPerMillion:
        rate.cacheReadPerToken === undefined
          ? undefined
          : rate.cacheReadPerToken * 1_000_000,
      cacheWritePerMillion:
        rate.cacheWritePerToken === undefined
          ? undefined
          : rate.cacheWritePerToken * 1_000_000,
    };

    current.callsCount += 1;
    current.promptTokens += usage.promptTokens;
    current.billablePromptTokens += estimated.billablePromptTokens;
    current.cachedPromptTokens += usage.cachedPromptTokens;
    current.cacheWriteTokens += usage.cacheWriteTokens;
    current.completionTokens += usage.completionTokens;
    current.estimatedCost += estimated.estimatedCost;
    openRouterCostByModel.set(usage.model, current);
  }

  const inboundSegments = estimateSmsSegments(inboundCharCount);
  const outboundSegments = estimateSmsSegments(outboundCharCount);
  const twilioPricing = TWILIO_US_PRICING_USD[senderType][carrier];
  const twilioInboundCost =
    inboundSegments *
    (twilioPricing.baseInboundPerSegment +
      twilioPricing.carrierInboundPerSegment);
  const twilioOutboundCost =
    outboundSegments *
    (twilioPricing.baseOutboundPerSegment +
      twilioPricing.carrierOutboundPerSegment);
  const totalTwilioCost = twilioInboundCost + twilioOutboundCost;

  const output = {
    assumptions: {
      openRouterPricingSource: hasFlag('--offline-pricing')
        ? 'fallback only'
        : OPENROUTER_MODELS_URL,
      twilioSenderType: senderType,
      twilioCarrier: carrier,
      includeFailedInbound,
      smsSegmentationAssumption:
        'GSM-7 segmentation assumed because raw SMS text is not present in the logs.',
      pricingNotes: [
        'OpenRouter model prices are fetched live unless --offline-pricing is passed.',
        'Cached prompt tokens use input_cache_read when the model exposes it; cache writes use input_cache_write or normal prompt price.',
        'Twilio rates are approximate US segment assumptions and should be checked against the account/carrier mix for billing-grade reports.',
      ],
    },
    openrouter: {
      callsCount: openRouterUsages.length,
      unknownModelCallsIgnored: unknownOpenRouterModels,
      totalEstimatedCostUsd: Number(totalOpenRouterCost.toFixed(6)),
      byModel: Object.fromEntries(
        [...openRouterCostByModel.entries()].map(([model, value]) => [
          model,
          {
            callsCount: value.callsCount,
            promptTokens: value.promptTokens,
            billablePromptTokens: value.billablePromptTokens,
            cachedPromptTokens: value.cachedPromptTokens,
            cacheWriteTokens: value.cacheWriteTokens,
            completionTokens: value.completionTokens,
            promptUsdPerMillion: Number(value.promptPerMillion.toFixed(6)),
            completionUsdPerMillion: Number(
              value.completionPerMillion.toFixed(6),
            ),
            cacheReadUsdPerMillion:
              value.cacheReadPerMillion === undefined
                ? undefined
                : Number(value.cacheReadPerMillion.toFixed(6)),
            cacheWriteUsdPerMillion:
              value.cacheWritePerMillion === undefined
                ? undefined
                : Number(value.cacheWritePerMillion.toFixed(6)),
            pricingSource: value.pricingSource,
            estimatedCostUsd: Number(value.estimatedCost.toFixed(6)),
          },
        ]),
      ),
    },
    twilio: {
      inboundMessagesCount: inboundMessageCount,
      failedInboundMessagesCountIncluded: includeFailedInbound
        ? failedInboundCount
        : 0,
      inboundCharsObserved: inboundCharCount,
      inboundSegmentsEstimated: inboundSegments,
      outboundMessagesCount: outboundMessageCount,
      outboundCharsObserved: outboundCharCount,
      outboundSegmentsEstimated: outboundSegments,
      inboundEstimatedCostUsd: Number(twilioInboundCost.toFixed(6)),
      outboundEstimatedCostUsd: Number(twilioOutboundCost.toFixed(6)),
      totalEstimatedCostUsd: Number(totalTwilioCost.toFixed(6)),
    },
    totals: {
      estimatedConversationCostUsd: Number(
        (totalOpenRouterCost + totalTwilioCost).toFixed(6),
      ),
    },
  };

  console.log(JSON.stringify(output, null, 2));

  const summaryLines = [
    '',
    'Summary',
    `OpenRouter: ${formatUsd(totalOpenRouterCost)}`,
    `Twilio: ${formatUsd(totalTwilioCost)}`,
    `Total: ${formatUsd(totalOpenRouterCost + totalTwilioCost)}`,
    `Inbound segments: ${inboundSegments}`,
    `Outbound segments: ${outboundSegments}`,
  ];
  process.stderr.write(`${summaryLines.join('\n')}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
