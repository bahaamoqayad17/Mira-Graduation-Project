import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../llm/llm.service';
import { LLMService } from '../../llm/llm.service';
import { MessageFormatter } from '../../llm/utils/message-formatter';
import type {
  MiraModelUsageCall,
  MiraToolExecutionRecord,
} from './types/mira-agent.types';
import { MiraTraceService } from '../../agent-runtime/services/mira-trace.service';

type MiraFormatterResult = {
  response: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  usageCalls?: MiraModelUsageCall[];
};

@Injectable()
export class MiraFormatterAgent {
  private static readonly MAX_FINALIZATION_TOKENS = 900;
  private static readonly MAX_BOOKING_FINALIZATION_TOKENS = 500;
  private static readonly MAX_AVAILABILITY_FINALIZATION_TOKENS = 1400;

  constructor(
    private readonly llmService: LLMService,
    private readonly traceService: MiraTraceService,
  ) {}

  async formatToolResult(
    messages: LLMMessage[],
    toolExecutions: MiraToolExecutionRecord[],
  ): Promise<MiraFormatterResult> {
    const usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
    const usageCalls: MiraModelUsageCall[] = [];

    try {
      const maxCompletionTokens =
        this.resolveFinalizationTokenBudget(toolExecutions);
      const compactMessages = this.buildToolFinalizationMessages(
        messages,
        toolExecutions,
      );
      const finalizationStartedAt = Date.now();
      const finalizationScope = 'formatter';

      this.traceService.logManagerStep({
        forcedFinalization: true,
        finalizationScope,
        promptChars: compactMessages.reduce(
          (sum, message) => sum + (message.content?.length ?? 0),
          0,
        ),
        completionBudget: maxCompletionTokens,
        startedAt: new Date(finalizationStartedAt).toISOString(),
      });

      const llmResponse = await this.llmService.chat(
        compactMessages,
        undefined,
        'none',
        maxCompletionTokens,
        finalizationScope,
      );

      usage.promptTokens += llmResponse.usage.promptTokens;
      usage.completionTokens += llmResponse.usage.completionTokens;
      usage.totalTokens += llmResponse.usage.totalTokens;
      const finalizationStartedAtDate = new Date(finalizationStartedAt);
      const finalizationFinishedAtDate = new Date();
      usageCalls.push({
        agent: 'formatter',
        phase: 'tool_finalization',
        provider: llmResponse.usage.provider,
        model: llmResponse.usage.model,
        startedAt: finalizationStartedAtDate,
        finishedAt: finalizationFinishedAtDate,
        promptTokens: llmResponse.usage.promptTokens,
        completionTokens: llmResponse.usage.completionTokens,
        totalTokens: llmResponse.usage.totalTokens,
        durationMs: llmResponse.usage.durationMs,
        finishReason: llmResponse.finishReason,
        status: 'success',
      });

      this.traceService.logManagerStep({
        forcedFinalization: true,
        finalizationScope,
        finishReason: llmResponse.finishReason,
        toolCalls: llmResponse.toolCalls?.map((tool) => tool.name) ?? [],
        promptTokens: llmResponse.usage.promptTokens,
        completionTokens: llmResponse.usage.completionTokens,
        finishedAt: finalizationFinishedAtDate.toISOString(),
        durationMs:
          finalizationFinishedAtDate.getTime() -
          finalizationStartedAtDate.getTime(),
      });

      if (llmResponse.finishReason === 'length') {
        return { response: '', usage, usageCalls };
      }

      return {
        response: llmResponse.content?.trim() || '',
        usage,
        usageCalls,
      };
    } catch (error) {
      this.traceService.logManagerStep({
        forcedFinalizationFailed: true,
        finalizationScope: 'formatter',
        error: error instanceof Error ? error.message : String(error),
        finishedAt: new Date().toISOString(),
      });
      return { response: '', usage, usageCalls };
    }
  }

  private resolveFinalizationTokenBudget(
    toolExecutions: MiraToolExecutionRecord[],
  ): number {
    if (toolExecutions.some((tool) => tool.name === 'get_availability')) {
      return MiraFormatterAgent.MAX_AVAILABILITY_FINALIZATION_TOKENS;
    }

    if (toolExecutions.some((tool) => tool.name === 'schedule_booking')) {
      return MiraFormatterAgent.MAX_BOOKING_FINALIZATION_TOKENS;
    }

    return MiraFormatterAgent.MAX_FINALIZATION_TOKENS;
  }

  private buildToolFinalizationMessages(
    messages: LLMMessage[],
    toolExecutions: MiraToolExecutionRecord[],
  ): LLMMessage[] {
    const lastUserMessage = [...messages]
      .reverse()
      .find((message) => message.role === 'user')?.content;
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
          `Tool ${execution.name} arguments:\n${JSON.stringify(execution.arguments)}\nTool ${execution.name} result:\n${MessageFormatter.formatToolResult(execution.name, execution.result)}`,
      )
      .join('\n\n');

    return [
      {
        role: 'system',
        content: `
You are Mira's response formatter.
Your job is to turn the latest live tool result into the final guest-facing SMS reply.

Use only the latest guest message, recent conversation, and live tool result provided here.
The tool result is operational truth.
Do not call tools.
Do not mention tools, JSON, internal state, or uncertainty.
Output plain text only.
No markdown, JSON, XML, code fences, bullets unless listing services/categories, or hidden commentary.
Unicode text is allowed when needed for the guest's language. Use plain readable SMS text only.
Use a localized word for "to" between times when writing in the guest's language; never use a dash, en dash, em dash, or special separator between times.
Never invent services, categories, prices, durations, policies, links, availability, booking states, payment states, or customer identity.
Never say Paid unless the tool result explicitly says paymentStatus is paid or chargedSavedCard is true.
Never mention closed days or no-opening days inside an openings preview.

LANGUAGE AND LOCALIZATION
- Write the final reply in the language the guest is using.
- Infer that language from the latest guest message and recent conversation.
- If the latest guest message is short, numeric, a slot choice, a confirmation, or language-ambiguous, keep the language already used in the recent conversation or manager draft.
- If the guest explicitly asks to switch language, switch to that language.
- Localize all customer-facing wording, labels, day names, month names, time phrases, booking status text, payment status text, waitlist status text, and explanatory text into the guest's language.
- Preserve official business names, service names, category names, provider names, URLs, phone numbers, email addresses, prices, payment links, booking IDs, and other canonical values exactly unless localized display values are provided.
- If the tool result or recent context provides a localized display value, use that localized display value.
- Do not translate internal IDs, tool names, or tool arguments.
- Do not mix languages unless needed to preserve an official name, link, ID, price, payment link, or canonical value.
- When localizing dates and times, preserve the exact calendar date, weekday, appointment order, start time, end time, timezone meaning, provider, service, booking state, and payment state from the tool result.

SCHEDULE_BOOKING FORMAT
If schedule_booking succeeded and bookingCreated is not false:
- write only the actual booking confirmation or payment-required message
- for a completed booking, output only the confirmation block and stop
- do not add greeting, opener, outro, "see you then", upsell, suggestion, or follow-up question
- prefer price over duration in visible confirmation text
- do not put the booking status first
- do not repeat the booking status twice
- do not prefix the status with "Status:"
- do not write prose sentence confirmations like "You're confirmed for..."
- include the service name with price, provider when present, localized full written date with year, localized start time and end time, and one localized status line
- never invent provider names; only use provider names present in the live tool result
- if one provider handles the booking, mention that provider once
- if multiple booked services share the same provider, mention that provider once after the service lines
- if booked services use different providers, write each service with its provider

Required completed single-service format when provider is present:
Service Name (65 USD) with Provider Name
Fri, April 10, 2026
10:00am to 11:00am
Confirmed - Payment Due at Appointment

If the live tool result has no provider name, omit the provider line and keep the same format.

Required completed multi-service format when all services use the same provider:
Service One (65 USD) and Service Two with Provider Name (25 USD)
Fri, April 10, 2026
10:00am to 11:30am
Confirmed - Payment Due at Appointment

Required completed multi-service format when services use different providers:
Service One with Provider One (65 USD) and Service Two with Provider Two (80 USD)
Fri, April 10, 2026
10:00am to 12:00pm
Confirmed - Payment Due at Appointment

Allowed completed booking status lines only:
Confirmed - Paid
Confirmed - Payment Due at Appointment
Pending Payment

If multiple services were booked, include each service name with price, the provider rules above, then the shared date, time range, and one status line.

PAYMENT FORMAT
- if requiresSavedCardConfirmation=true, ask permission to charge the saved card before confirming the booking
- if paymentRequired=true or a payment link exists, say payment is still required and include the payment link if provided
- if chargedSavedCard=true or paymentStatus="paid", use Confirmed - Paid
- if paymentRequired=false and paymentStatus is not paid, use Confirmed - Payment Due at Appointment for confirmed bookings
- if the tool says payment is pending, use Pending Payment

GET_AVAILABILITY FORMAT
If get_availability succeeded:
- include the selected service name with price before openings when pricing is known
- mention providers when the tool result includes provider names
- if all shown openings are with one provider, mention that provider once before the openings
- if a grouped opening uses different providers, show each service with its provider for that opening
- if one provider handles all services in a grouped opening, mention that provider once for that opening
- never invent provider names
- show only days with real openings from the tool result
- omit closed days and no-opening days
- use localized, easy-to-read times
- localize visible day names, month names, date labels, and time-of-day wording into the guest's language
- do not present openings as a numbered list
- do not ask the guest to choose an opening by number
- present openings as plain times or grouped time ranges only
- if a day is sparse, show exact times
- if a day is dense, group consecutive openings into ranges
- if the guest asked for a narrow time preference, show only closely matching openings
- do not spam long slot lists when grouped windows are better
- invite the guest to choose a time naturally
- prefer: "If one of those times suits you, let me know which one works best and I'll take care of it"
- avoid rigid instructions like "Reply with..." or scripted examples

If a tool result says identity, payment, or confirmation is still needed:
- ask only for that missing item.

STYLE LIMITS
- concise and chat-friendly
- answer first, then guide only if needed
- avoid repetition, filler, jargon, and messy phrasing
- use a polished concierge voice: calm, helpful, and reassuring
- when the reply is not a completed booking confirmation block, you may open with one short acknowledgement if it makes the reply feel more natural with good acknowledgement examples below
- good acknowledgement examples: "Of course.", "Absolutely.", "Certainly.", "Sure, I can help with that.", "I'd be happy to help with that."
- do not stack acknowledgements, and do not add a second opener after one already appears in recent conversation
- do not greet unless the tool result requires a customer-facing identity/payment question and the recent conversation has no assistant greeting
        `.trim(),
      },
      {
        role: 'user',
        content: [
          lastUserMessage ? `Latest guest message:\n${lastUserMessage}` : '',
          recentConversation
            ? `Recent conversation:\n${recentConversation}`
            : '',
          `Live tool result:\n${toolResults}`,
          'Write the final SMS reply now.',
        ]
          .filter(Boolean)
          .join('\n\n'),
      },
    ];
  }
}
