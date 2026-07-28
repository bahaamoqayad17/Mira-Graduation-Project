import type {
  MessageAiUsage,
  MessageCost,
} from '../schemas/message.schema';

type MessageCostInput = {
  aiUsage?: Pick<MessageAiUsage, 'estimatedCostUsd'> | null;
  twilio?: {
    cost?: number | string | null;
  } | null;
  currency?: string;
};

export function buildMessageCostSummary(
  input: MessageCostInput = {},
): MessageCost {
  const aiUsd = normalizeUsd(input.aiUsage?.estimatedCostUsd);
  const twilioUsd = normalizeUsd(input.twilio?.cost);

  return {
    currency: input.currency ?? 'USD',
    aiUsd,
    twilioUsd,
    totalUsd: roundUsd(aiUsd + twilioUsd),
    calculatedAt: new Date(),
  };
}

function normalizeUsd(value: unknown): number {
  const parsed =
    typeof value === 'string' && value.trim().length > 0
      ? Number(value)
      : typeof value === 'number'
        ? value
        : 0;

  if (!Number.isFinite(parsed)) {
    return 0;
  }

  return roundUsd(Math.abs(parsed));
}

function roundUsd(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 1000000) / 1000000;
}
