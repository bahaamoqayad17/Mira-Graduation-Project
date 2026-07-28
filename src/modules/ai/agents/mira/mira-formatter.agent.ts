import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../llm/llm.service';
import { LLMService } from '../../llm/llm.service';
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

type MiraFormatterMode =
  | 'availability'
  | 'booking_action'
  | 'booking_lookup'
  | 'identity'
  | 'payment'
  | 'waitlist'
  | 'generic';

type FormatterPayloadRecord = {
  tool: string;
  success: boolean;
  arguments?: Record<string, unknown>;
  preferredDisplay?: unknown;
  fallbackData?: unknown;
  error?: string;
};

@Injectable()
export class MiraFormatterAgent {
  private static readonly MAX_FINALIZATION_TOKENS = 900;
  private static readonly MAX_BOOKING_FINALIZATION_TOKENS = 500;
  private static readonly MAX_AVAILABILITY_FINALIZATION_TOKENS = 1400;
  private static readonly MAX_WAITLIST_FINALIZATION_TOKENS = 700;
  private static readonly MAX_SMS_CHARACTERS = 1500;

  constructor(
    private readonly llmService: LLMService,
    private readonly traceService: MiraTraceService,
  ) {}

  async formatToolResult(
    toolExecutions: MiraToolExecutionRecord[],
  ): Promise<MiraFormatterResult> {
    const usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
    const usageCalls: MiraModelUsageCall[] = [];

    try {
      const directResponse = this.tryRenderDirectResponse(toolExecutions);
      if (directResponse) {
        this.traceService.logManagerStep({
          forcedFinalization: true,
          finalizationScope: 'formatter',
          formatterMode: this.resolveFormatterMode(toolExecutions),
          directRender: true,
        });
        return {
          response: this.enforceSmsLength(directResponse),
          usage,
          usageCalls,
        };
      }

      const maxCompletionTokens =
        this.resolveFinalizationTokenBudget(toolExecutions);
      const formatterPayload = this.buildFormatterPayload(toolExecutions);
      const compactMessages = this.buildToolFinalizationMessages(
        toolExecutions,
        formatterPayload,
      );
      const finalizationStartedAt = Date.now();
      const finalizationScope = 'formatter';
      const formatterMode = this.resolveFormatterMode(toolExecutions);

      this.traceService.logManagerStep({
        forcedFinalization: true,
        finalizationScope,
        formatterMode,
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

      const response = this.enforceSmsLength(llmResponse.content?.trim() || '');

      return {
        response,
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

  private tryRenderDirectResponse(
    toolExecutions: MiraToolExecutionRecord[],
  ): string | undefined {
    const lastExecution = [...toolExecutions].reverse().find(Boolean);
    if (!lastExecution) {
      return undefined;
    }

    if (
      !['schedule_booking', 'reschedule_booking', 'cancel_booking'].includes(
        lastExecution.name,
      )
    ) {
      return undefined;
    }

    return this.renderDirectBookingAction(lastExecution);
  }

  private renderDirectBookingAction(
    execution: MiraToolExecutionRecord,
  ): string | undefined {
    const data =
      execution.result?.data &&
      typeof execution.result.data === 'object' &&
      !Array.isArray(execution.result.data)
        ? (execution.result.data as Record<string, unknown>)
        : undefined;
    if (!data) {
      return undefined;
    }

    if (!execution.result.success) {
      const missingFields = Array.isArray(data.missingFields)
        ? data.missingFields
        : [];
      const missingIdentityFields = Array.isArray(data.missingIdentityFields)
        ? data.missingIdentityFields
        : [];

      if (missingFields.includes('startAt')) {
        return 'Sure, I can help with that. To schedule your appointment, please provide the exact appointment start time you want.';
      }

      if (missingIdentityFields.includes('name')) {
        return 'Sure, I can help with that. Before I book it, what name should I put on the appointment?';
      }

      return undefined;
    }

    if (data.requiresSavedCardConfirmation === true) {
      const savedCard =
        data.savedCard && typeof data.savedCard === 'object'
          ? (data.savedCard as Record<string, unknown>)
          : undefined;
      const brand =
        typeof savedCard?.brand === 'string' ? savedCard.brand : 'saved card';
      const last4 =
        typeof savedCard?.last4 === 'string' ? savedCard.last4 : undefined;
      return last4
        ? `Of course. I have your ${brand} ending in ${last4} on file. Would you like me to use it for this booking?`
        : 'Of course. I have a saved card on file. Would you like me to use it for this booking?';
    }

    const bookingSummary =
      data.presentation && typeof data.presentation === 'object'
        ? this.buildBookingActionFormatterDisplay(
            data.presentation as Record<string, unknown>,
          )
        : data.bookingSummary && typeof data.bookingSummary === 'object'
          ? this.buildBookingActionFormatterDisplay(
              data.bookingSummary as Record<string, unknown>,
            )
          : undefined;
    if (!bookingSummary || typeof bookingSummary !== 'object') {
      if (typeof data.message === 'string' && data.message.trim()) {
        return data.message.trim();
      }
      return undefined;
    }

    const summary = bookingSummary as Record<string, unknown>;
    const rendered = this.renderStructuredBookingConfirmation(
      execution.name,
      summary,
      data,
    );
    return rendered || undefined;
  }

  private resolveFinalizationTokenBudget(
    toolExecutions: MiraToolExecutionRecord[],
  ): number {
    if (toolExecutions.some((tool) => tool.name === 'get_availability')) {
      return MiraFormatterAgent.MAX_AVAILABILITY_FINALIZATION_TOKENS;
    }

    if (toolExecutions.some((tool) => tool.name === 'waitlist_management')) {
      return MiraFormatterAgent.MAX_WAITLIST_FINALIZATION_TOKENS;
    }

    if (
      toolExecutions.some((tool) =>
        [
          'schedule_booking',
          'get_customer_bookings',
          'reschedule_booking',
          'cancel_booking',
        ].includes(tool.name),
      )
    ) {
      return MiraFormatterAgent.MAX_BOOKING_FINALIZATION_TOKENS;
    }

    return MiraFormatterAgent.MAX_FINALIZATION_TOKENS;
  }

  private buildToolFinalizationMessages(
    toolExecutions: MiraToolExecutionRecord[],
    formatterPayload: FormatterPayloadRecord[],
  ): LLMMessage[] {
    const formatterMode = this.resolveFormatterMode(toolExecutions);
    const toolResults = JSON.stringify(formatterPayload);

    return [
      {
        role: 'system',
        content: this.buildFormatterSystemPrompt(formatterMode),
      },
      {
        role: 'user',
        content: [
          `Formatter mode: ${formatterMode}`,
          `Live tool result:\n${toolResults}`,
          'Write the final SMS reply now.',
        ]
          .filter(Boolean)
          .join('\n\n'),
      },
    ];
  }

  private buildFormatterPayload(
    toolExecutions: MiraToolExecutionRecord[],
  ): FormatterPayloadRecord[] {
    return toolExecutions.map((execution) =>
      this.buildFormatterPayloadRecord(execution),
    );
  }

  private buildFormatterPayloadRecord(
    execution: MiraToolExecutionRecord,
  ): FormatterPayloadRecord {
    const result = execution.result;
    const data = result?.data;

    return {
      tool: execution.name,
      success: !!result?.success,
      arguments: execution.arguments,
      preferredDisplay: this.extractPreferredDisplay(execution.name, data),
      fallbackData: this.extractFallbackData(execution.name, data),
      error: result?.error,
    };
  }

  private extractPreferredDisplay(toolName: string, data: unknown): unknown {
    if (!data || typeof data !== 'object') {
      return undefined;
    }

    const record = data as Record<string, unknown>;

    if (
      toolName === 'get_availability' &&
      record.presentation &&
      typeof record.presentation === 'object'
    ) {
      return this.buildAvailabilityFormatterDisplay(
        record.presentation as Record<string, unknown>,
      );
    }

    if (
      ['schedule_booking', 'reschedule_booking', 'cancel_booking'].includes(
        toolName,
      )
    ) {
      if (
        record.presentation &&
        typeof record.presentation === 'object'
      ) {
        return this.buildBookingActionFormatterDisplay(
          record.presentation as Record<string, unknown>,
        );
      }

      if (this.looksLikeBookingSummary(record)) {
        return this.buildBookingActionFormatterDisplay(record);
      }

      if (
        record.bookingSummary &&
        typeof record.bookingSummary === 'object'
      ) {
        return this.buildBookingActionFormatterDisplay(
          record.bookingSummary as Record<string, unknown>,
        );
      }

      if (record.summary !== undefined) {
        return record.summary;
      }
    }

    return undefined;
  }

  private looksLikeBookingSummary(record: Record<string, unknown>): boolean {
    return (
      Array.isArray(record.bookings) &&
      Array.isArray(record.requestedServices)
    );
  }

  private extractFallbackData(toolName: string, data: unknown): unknown {
    if (!data || typeof data !== 'object') {
      return data;
    }

    const record = data as Record<string, unknown>;

    if (toolName === 'get_availability') {
      const baseFallback = {
        source: record.source,
        scope: record.scope,
        requestedServiceIds: (record.request as Record<string, unknown> | undefined)
          ?.serviceIds,
        selectedServices: record.services,
        selectedProvider: record.provider,
      };
      return baseFallback;
    }

    if (
      ['schedule_booking', 'reschedule_booking', 'cancel_booking'].includes(
        toolName,
      )
    ) {
      return {
        paymentRequired: record.paymentRequired,
        paymentFlow: record.paymentFlow,
        paymentStatus: record.paymentStatus,
        chargedSavedCard: record.chargedSavedCard,
        requiresSavedCardConfirmation: record.requiresSavedCardConfirmation,
        paymentLink: record.paymentLink,
        message: record.message,
        error: record.error,
      };
    }

    return data;
  }

  private buildBookingActionFormatterDisplay(
    bookingSummary: Record<string, unknown>,
  ): Record<string, unknown> {
    const bookings = Array.isArray(bookingSummary.bookings)
      ? bookingSummary.bookings.map((booking) => {
          const row =
            booking && typeof booking === 'object'
              ? (booking as Record<string, unknown>)
              : {};
          return {
            _id: row._id,
            serviceName: row.serviceName,
            providerName: row.providerName,
            amount: row.amount,
            currency: row.currency,
            status: row.status,
            displayDate: row.displayDate,
            displayStartTime: row.displayStartTime,
            displayEndTime: row.displayEndTime,
          };
        })
      : [];

    return {
      bookings,
      requestedServiceIds: bookingSummary.requestedServiceIds,
      requestedServices: bookingSummary.requestedServices,
      combinedDisplayDate: bookingSummary.combinedDisplayDate,
      combinedDisplayStartTime: bookingSummary.combinedDisplayStartTime,
      combinedDisplayEndTime: bookingSummary.combinedDisplayEndTime,
      multiService: bookingSummary.multiService,
      providerNames: bookingSummary.providerNames,
      singleProviderName: bookingSummary.singleProviderName,
    };
  }

  private renderStructuredBookingConfirmation(
    toolName: string,
    bookingSummary: Record<string, unknown>,
    data: Record<string, unknown>,
  ): string {
    const bookings = Array.isArray(bookingSummary.bookings)
      ? bookingSummary.bookings
      : [];
    const requestedServices = Array.isArray(bookingSummary.requestedServices)
      ? bookingSummary.requestedServices
      : [];
    const singleProviderName =
      typeof bookingSummary.singleProviderName === 'string'
        ? bookingSummary.singleProviderName
        : undefined;
    const combinedDisplayDate =
      typeof bookingSummary.combinedDisplayDate === 'string'
        ? bookingSummary.combinedDisplayDate
        : undefined;
    const combinedDisplayStartTime =
      typeof bookingSummary.combinedDisplayStartTime === 'string'
        ? bookingSummary.combinedDisplayStartTime
        : undefined;
    const combinedDisplayEndTime =
      typeof bookingSummary.combinedDisplayEndTime === 'string'
        ? bookingSummary.combinedDisplayEndTime
        : undefined;

    const entries = bookings.map((booking, index) => {
      const row =
        booking && typeof booking === 'object'
          ? (booking as Record<string, unknown>)
          : {};
      const requested =
        requestedServices[index] && typeof requestedServices[index] === 'object'
          ? (requestedServices[index] as Record<string, unknown>)
          : requestedServices.length === 1 &&
              requestedServices[0] &&
              typeof requestedServices[0] === 'object'
            ? (requestedServices[0] as Record<string, unknown>)
            : undefined;

      const serviceName =
        typeof row.serviceName === 'string' && row.serviceName.trim()
          ? row.serviceName
          : typeof requested?.name === 'string'
            ? requested.name
            : 'Service';
      const providerName =
        typeof row.providerName === 'string' && row.providerName.trim()
          ? row.providerName
          : singleProviderName;
      const amount =
        typeof row.amount === 'number'
          ? row.amount
          : typeof requested?.price === 'number'
            ? requested.price
            : 0;
      const currency =
        typeof row.currency === 'string' && row.currency.trim()
          ? row.currency
          : typeof requested?.currency === 'string'
            ? requested.currency
            : 'USD';
      const displayDate =
        typeof row.displayDate === 'string' ? row.displayDate : combinedDisplayDate;
      const displayStartTime =
        typeof row.displayStartTime === 'string'
          ? row.displayStartTime
          : combinedDisplayStartTime;
      const displayEndTime =
        typeof row.displayEndTime === 'string'
          ? row.displayEndTime
          : combinedDisplayEndTime;

      return {
        serviceName,
        providerName,
        amount,
        currency,
        displayDate,
        displayStartTime,
        displayEndTime,
      };
    });

    const serviceLine = this.renderBookingServiceLine(entries, singleProviderName);
    const dateLine = combinedDisplayDate ?? entries[0]?.displayDate ?? '';
    const startTime = combinedDisplayStartTime ?? entries[0]?.displayStartTime ?? '';
    const endTime = combinedDisplayEndTime ?? entries[entries.length - 1]?.displayEndTime ?? '';
    const timeLine =
      startTime && endTime ? `${startTime} to ${endTime}` : startTime || endTime;

    if (toolName === 'cancel_booking') {
      return [serviceLine, dateLine, timeLine, 'Cancelled']
        .filter(Boolean)
        .join('\n');
    }

    if (data.paymentRequired === true) {
      if (typeof data.paymentLink === 'string' && data.paymentLink.trim()) {
        return [
          serviceLine,
          dateLine,
          timeLine,
          'Pending Payment',
          data.paymentLink.trim(),
        ]
          .filter(Boolean)
          .join('\n');
      }

      return [serviceLine, dateLine, timeLine, 'Pending Payment']
        .filter(Boolean)
        .join('\n');
    }

    const statusLine =
      data.chargedSavedCard === true || data.paymentStatus === 'paid'
        ? 'Confirmed - Paid'
        : 'Confirmed - Payment Due at Appointment';

    return [serviceLine, dateLine, timeLine, statusLine]
      .filter(Boolean)
      .join('\n');
  }

  private renderBookingServiceLine(
    entries: Array<{
      serviceName: string;
      providerName?: string;
      amount: number;
      currency: string;
    }>,
    singleProviderName?: string,
  ): string {
    if (entries.length === 0) {
      return 'Booking';
    }

    if (entries.length === 1) {
      const entry = entries[0];
      const amountText = this.renderMoney(entry.amount, entry.currency);
      return entry.providerName
        ? `${entry.serviceName} (${amountText}) By ${entry.providerName}`
        : `${entry.serviceName} (${amountText})`;
    }

    const uniqueProviders = Array.from(
      new Set(entries.map((entry) => entry.providerName).filter(Boolean)),
    );

    if (singleProviderName || uniqueProviders.length === 1) {
      const sharedProvider = singleProviderName ?? (uniqueProviders[0] as string);
      const serviceText = entries
        .map(
          (entry) =>
            `${entry.serviceName} (${this.renderMoney(entry.amount, entry.currency)})`,
        )
        .join(' and ');
      return `${serviceText} By ${sharedProvider}`;
    }

    return entries
      .map((entry) => {
        const amountText = this.renderMoney(entry.amount, entry.currency);
        return entry.providerName
          ? `${entry.serviceName} By ${entry.providerName} (${amountText})`
          : `${entry.serviceName} (${amountText})`;
      })
      .join(' and ');
  }

  private renderMoney(amount: number, currency: string): string {
    const normalizedAmount = Number.isFinite(amount) ? amount : 0;
    const normalizedCurrency = currency?.trim() || 'USD';
    const displayAmount = Number.isInteger(normalizedAmount)
      ? String(normalizedAmount)
      : normalizedAmount.toFixed(2).replace(/\.00$/, '');
    return `${displayAmount} ${normalizedCurrency}`;
  }

  private buildAvailabilityFormatterDisplay(
    preferredDisplay: Record<string, unknown>,
  ): Record<string, unknown> {
    const replyCase =
      typeof preferredDisplay.replyCase === 'string'
        ? preferredDisplay.replyCase
        : 'simple';
    const header =
      preferredDisplay.header && typeof preferredDisplay.header === 'object'
        ? preferredDisplay.header
        : {
            service: preferredDisplay.service,
            price: preferredDisplay.price,
            provider: preferredDisplay.provider,
          };
    const guidance =
      preferredDisplay.guidance && typeof preferredDisplay.guidance === 'object'
        ? preferredDisplay.guidance
        : undefined;
    const renderHints =
      preferredDisplay.renderHints &&
      typeof preferredDisplay.renderHints === 'object'
        ? preferredDisplay.renderHints
        : undefined;
    const days = Array.isArray(preferredDisplay.days)
      ? preferredDisplay.days
      : [];

    const compactDays = days.map((day) => {
      const row = day as Record<string, unknown>;
      const date = row.date;

      switch (replyCase) {
        case 'single_provider_week':
        case 'simple':
          return {
            date,
            windows: row.windows,
          };
        case 'multi_provider_week':
          return {
            date,
            providerWindows: row.providerWindows,
          };
        case 'grouped_services':
          return {
            date,
            windows: row.windows,
          };
        case 'grouped_multi_provider':
          return {
            date,
            openings: this.compactAvailabilityOpenings(row.openings),
          };
        default:
          return {
            date,
            windows: row.windows,
            providerWindows: row.providerWindows,
            openings: this.compactAvailabilityOpenings(row.openings),
          };
      }
    });

    return {
      kind: preferredDisplay.kind,
      replyCase,
      hasOpenings: preferredDisplay.hasOpenings,
      header,
      guidance,
      renderHints,
      days: compactDays,
    };
  }

  private compactAvailabilityOpenings(value: unknown): unknown {
    if (!Array.isArray(value)) {
      return value;
    }

    return value.map((opening) => {
      if (!opening || typeof opening !== 'object') {
        return opening;
      }

      const record = opening as Record<string, unknown>;
      const services = Array.isArray(record.services)
        ? record.services.map((service) => {
            if (!service || typeof service !== 'object') {
              return service;
            }

            const serviceRecord = service as Record<string, unknown>;
            return {
              service: serviceRecord.service,
              price: serviceRecord.price,
              provider: serviceRecord.provider,
              start: serviceRecord.start,
            };
          })
        : record.services;

      return {
        start: record.start,
        provider: record.provider,
        grouped: record.grouped,
        multiProvider: record.multiProvider,
        services,
      };
    });
  }

  private resolveFormatterMode(
    toolExecutions: MiraToolExecutionRecord[],
  ): MiraFormatterMode {
    const lastExecution = [...toolExecutions].reverse().find(Boolean);
    if (!lastExecution) {
      return 'generic';
    }

    if (lastExecution.name === 'get_availability') {
      return 'availability';
    }

    if (lastExecution.name === 'update_customer_identity') {
      return 'identity';
    }

    if (lastExecution.name === 'check_payment_status') {
      return 'payment';
    }

    if (lastExecution.name === 'waitlist_management') {
      return 'waitlist';
    }

    if (lastExecution.name === 'get_customer_bookings') {
      return 'booking_lookup';
    }

    if (
      ['schedule_booking', 'reschedule_booking', 'cancel_booking'].includes(
        lastExecution.name,
      )
    ) {
      return 'booking_action';
    }

    return 'generic';
  }

  private buildFormatterSystemPrompt(mode: MiraFormatterMode): string {
    const sharedRules = `
<ROLE>
You are Mira's response formatter.
Your job is to turn the live tool result into the final guest-facing SMS reply.
</ROLE>

<SOURCE_OF_TRUTH>
- Use only the live tool result provided here.
- The tool result is operational truth.
- If the tool result includes a preferredDisplay block, treat that as the first source for guest-facing wording.
- If preferredDisplay is missing something essential, use fallbackData for support.
- Do not mix preferredDisplay and fallbackData casually.
- Use fallbackData only to fill a clearly missing factual gap.
- If preferredDisplay already gives you the answer shape, stay with that shape.
</SOURCE_OF_TRUTH>

<HARD_RULES>
- Do not call tools.
- Do not mention tools, JSON, internal state, or uncertainty.
- Output plain text only.
- No markdown, JSON, XML, code fences, bullets unless listing services/categories, or hidden commentary.
- Unicode text is allowed when needed for the guest's language. Use plain readable SMS text only.
- Use a localized word for "to" between times when writing in the guest's language; never use a dash, en dash, em dash, or special separator between times.
- Never invent services, categories, prices, durations, policies, links, availability, booking states, payment states, or customer identity.
- Never say Paid unless the tool result explicitly says paymentStatus is paid or chargedSavedCard is true.
- Never mention closed days or no-opening days inside an openings preview.
</HARD_RULES>

<LANGUAGE_AND_LOCALIZATION>
- If the tool result clearly indicates a guest-facing language or localized display text, use it consistently.
- Localize all customer-facing wording, labels, day names, month names, time phrases, booking status text, payment status text, waitlist status text, and explanatory text into the guest's language.
- Preserve official business names, service names, category names, provider names, URLs, phone numbers, email addresses, prices, payment links, booking IDs, and other canonical values exactly unless localized display values are provided.
- If the tool result provides a localized display value, use that localized display value.
- Do not translate internal IDs, tool names, or tool arguments.
- Do not mix languages unless needed to preserve an official name, link, ID, price, payment link, or canonical value.
- When localizing dates and times, preserve the exact calendar date, weekday, appointment order, start time, end time, timezone meaning, provider, service, booking state, and payment state from the tool result.
</LANGUAGE_AND_LOCALIZATION>

<STYLE>
- Keep the reply concise, clear, and guest-facing.
- Answer first, then guide only if needed.
- Avoid repetition, filler, jargon, and awkward phrasing.
- Use a polished concierge voice: calm, helpful, and reassuring.
- The tone should feel hospitality-led: warm, attentive, welcoming, and easy to trust.
- The guest should feel guided, looked after, and comfortable moving to the next step.
- When it fits naturally, begin with one short comfort-forward acknowledgement before the practical answer.
- Prefer acknowledgement phrases such as "Of course.", "Absolutely.", "Sure, I can help with that.", "I'd be happy to help with that.", or "Certainly."
- The acknowledgement should make the guest feel guided and taken care of, not scripted or overly salesy.
- Keep the final reply under 1500 characters.
- When the reply is not a completed booking confirmation block, you may open with one short acknowledgement if it helps the message feel natural.
- Good acknowledgement examples: "Of course.", "Absolutely.", "Certainly.", "Sure, I can help with that.", "I'd be happy to help with that."
- Do not stack acknowledgements.
- Do not greet unless the tool result requires a customer-facing identity or payment question.
</STYLE>
`.trim();

    return [sharedRules, this.buildModeInstructions(mode)]
      .filter(Boolean)
      .join('\n\n');
  }

  private buildModeInstructions(mode: MiraFormatterMode): string {
    const modeInstructions: Record<MiraFormatterMode, string> = {
      availability: `
<MODE>availability</MODE>

Only format the availability result.
Do not write booking confirmation language unless the tool result explicitly says a booking was created.

<AVAILABILITY_OBJECTIVE>
- Turn the tool truth into one clean guest-facing openings reply.
- Stay factual, compact, and easy to scan.
- Never drift into booking-confirmation language unless the tool result explicitly says a booking was created.
- If the tool result includes a preferredDisplay block, use that block first for service name, price, provider label, visible days, slot lists, and grouped windows.
</AVAILABILITY_OBJECTIVE>

<AVAILABILITY_FALLBACK_RULES>
- For availability, prefer preferredDisplay.header, preferredDisplay.replyCase, preferredDisplay.renderHints, preferredDisplay.guidance, and preferredDisplay.days.
- For grouped single-provider availability, prefer preferredDisplay.days[].windows when they are present.
- Use fallbackData only if a clearly necessary fact is missing from preferredDisplay.
- Good fallback uses: missing provider name, missing service detail, or missing normalized opening segment detail.
- Bad fallback uses: changing the preferredDisplay reply shape, rebuilding the whole answer from scratch, or pulling in extra raw details that the guest does not need.
</AVAILABILITY_FALLBACK_RULES>

<AVAILABILITY_REPLY_SHAPE>
- For a normal successful openings reply, begin with one short hospitality-style acknowledgement.
- Good openings acknowledgements include:
- "Of course."
- "Absolutely."
- "Sure, I can help with that."
- "I'd be happy to help with that."
- "Certainly."
- After the acknowledgement, move directly into the service, price, provider, and openings.
- The openings reply should feel like guidance, not a cold data dump.
- Preferred flow:
- acknowledgement
- service / price / provider context
- openings by day
- one short next-step line
- Do not greet by name at the start of an openings reply unless the tool result clearly requires that style.
- Do not start a normal openings reply abruptly with only the service name and times unless the tool result is extremely minimal.
</AVAILABILITY_REPLY_SHAPE>

<PRICE_RULES>
- When the tool result includes a real service price, always show that price beside the selected service name.
- When preferredDisplay.header.services is present for a grouped or multi-service opening, use those real service names as the selected service group instead of collapsing to one service.
- Put the selected service name and price before the openings.
- Use the exact price from the tool result.
- Prefer the preferredDisplay price when one is present there.
- If no real price is present in the tool result, omit price entirely.
- Never invent pricing.
- Never substitute phrases such as "price on request".
- Treat prices as USD and render them naturally, for example "65 USD" or "$65", but stay consistent within one reply.
</PRICE_RULES>

<PROVIDER_RULES>
- When the tool result includes a real provider name, use that real provider name.
- Prefer the preferredDisplay provider label when one is present there.
- If both a provider ID and provider name appear anywhere in the tool result, ignore the ID and use only the real provider name.
- Never show Mongo-style IDs, internal IDs, provider IDs, service IDs, booking IDs, or any internal identifier in the guest-facing reply.
- If no real provider name is present, omit provider wording entirely instead of guessing.
- Never output placeholder text such as "Provider Name", "By Provider Name", or "with Provider Name".
- Never invent provider names.
- When one real provider covers all shown openings, mention that provider once before the openings using the shape "By <actual provider name>".
- When different openings belong to different providers, label each opening or opening group with its real provider so the guest can see who each time is by.
- When a grouped opening uses different providers, show each service with its real provider for that opening.
- When one provider handles all services inside a grouped opening, mention that provider once for that opening.
</PROVIDER_RULES>

<DAY_AND_DATE_RULES>
- Show only days that have real openings in the tool result.
- Prefer the visible day list from the preferredDisplay block when it exists.
- Omit closed days completely.
- Omit no-opening days completely.
- Never say "No openings", "closed", "unavailable", or similar wording for omitted days.
- Use human-readable weekday and date labels such as "Thu, Jul 16" or the localized equivalent.
- Never show raw ISO dates such as "2026-07-16".
- Localize visible day names, month names, date labels, and time-of-day wording into the guest's language.
</DAY_AND_DATE_RULES>

<OPENINGS_PRESENTATION_RULES>
- Present openings as plain times or grouped time ranges only.
- If the tool result includes preferredDisplay windows for a day, prefer those windows over rebuilding the same grouping yourself.
- If the tool result includes providerWindows for a day, use those provider-specific windows when different providers have different openings.
- If the tool result includes preferredDisplay openings with grouped service segments, use those exact segments as the source of truth for which service is by which provider and at what time.
- For grouped multi-service openings, keep the service/provider pairing exactly as given in the preferredDisplay opening services array.
- Do not present openings as a numbered list.
- Do not ask the guest to choose an opening by number.
- If a day is sparse, show exact times.
- If a day is dense, merge the day's openings into the fewest natural continuous ranges you can.
- Keep merging through small and normal breaks.
- Split into a new range only when there is a significant gap that would matter to a guest, usually more than about 120 minutes without openings.
- Do not create multiple same-day groups just because of small operational gaps between nearby openings.
- Keep the whole requested week view when the tool result provides a week view, but compress each day enough to keep the final SMS under 1500 characters.
- If the guest asked for a narrow time preference, show only closely matching openings.
- Never summarize vaguely with phrases such as "many openings", "lots available", or "morning and afternoon options".
- Always show actual times or actual grouped time ranges from the tool result.
</OPENINGS_PRESENTATION_RULES>

<AVAILABILITY_TEMPLATES>
Use the preferredDisplay.replyCase as the main formatting template selector.

Template for preferredDisplay.replyCase = "single_provider_week":
"Of course. I can help with that. Here are the next [service] openings [with provider if present]:"
[Day 1]: [window list]
[Day 2]: [window list]
[Closing]

Template for preferredDisplay.replyCase = "multi_provider_week":
"Of course. I can help with that. Here are the next [service] openings:"
[Day 1]: [provider A] [window list]
[Day 1]: [provider B] [window list]
[Day 2]: [provider A] [window list]
[Closing]

Template for preferredDisplay.replyCase = "grouped_services":
"Of course. I can help with that. Here are the next openings for [service group] [with provider if one provider handles all services]:"
[Day 1]: [grouped window list]
[optional one short service/provider breakdown only when it helps clarity]
[Closing]

Template for preferredDisplay.replyCase = "grouped_multi_provider":
"Of course. I can help with that. Here are the next openings for [service group]:"
[Day 1]: [start-end]
[Service one] by [Provider one], [Service two] by [Provider two]
[Closing]

Template for preferredDisplay.replyCase = "simple":
"Of course. I can help with that. Here are the next openings:"
[Day 1]: [window list]
[Closing]

Keep the wording natural, but stay close to the selected template.
</AVAILABILITY_TEMPLATES>

<CLOSING_RULES>
- Invite the guest to choose a time naturally.
- Prefer wording like: "If one of those times suits you, let me know which one works best and I'll take care of it."
- Other good hospitality-style closings are:
- "If any of those times work well for you, let me know and I'll take care of the rest."
- "If one of those options suits you, just tell me which one works best and I'll get it set up."
- "Whenever you're ready, let me know which time you prefer and I'll handle it for you."
- Keep the closing warm and guided, but brief.
- Avoid rigid instructions such as "Reply with..." unless the tool result truly requires that format.
</CLOSING_RULES>
`.trim(),
      booking_action: `
<MODE>booking_action</MODE>

Only format the booking action result.
This includes direct booking, reschedule, or cancel.

<BOOKING_CONFIRMATION_RULES>
- If a booking action tool succeeded and bookingCreated is not false:
- write only the actual booking confirmation or payment-required message
- for a completed booking, output only the confirmation block and stop
- do not add greeting, opener, outro, "see you then", upsell, suggestion, or follow-up question
- prefer price over duration in visible confirmation text
- do not put the booking status first
- do not repeat the booking status twice
- do not prefix the status with "Status:"
- do not write prose sentence confirmations like "You're confirmed for..."
- include the service name with price, provider when present, localized full written date with year, localized start time and end time, and one localized status line
- if the live tool result includes displayDate, displayStartTime, displayEndTime, combinedDisplayDate, combinedDisplayStartTime, or combinedDisplayEndTime, use those exact display fields as the source of truth
- when those display fields are present, do not reinterpret raw ISO timestamps yourself
- never invent provider names; only use provider names present in the live tool result
- if one provider handles the booking, mention that provider once
- if multiple booked services share the same provider, mention that provider once after the service lines
- if booked services use different providers, write each service with its provider
</BOOKING_CONFIRMATION_RULES>

<REQUIRED_FORMATS>
Required completed single-service format when provider is present:
Service Name (65 USD) By Provider Name
Fri, April 10, 2026
10:00am to 11:00am
Confirmed - Payment Due at Appointment

If the live tool result has no provider name, omit the provider line and keep the same format.

Required completed multi-service format when all services use the same provider:
Service One (65 USD) and Service Two By Provider Name (25 USD)
Fri, April 10, 2026
10:00am to 11:30am
Confirmed - Payment Due at Appointment

Required completed multi-service format when services use different providers:
Service One By Provider One (65 USD) and Service Two By Provider Two (80 USD)
Fri, April 10, 2026
10:00am to 12:00pm
Confirmed - Payment Due at Appointment
</REQUIRED_FORMATS>

<STATUS_RULES>
Allowed completed booking status lines only:
Confirmed - Paid
Confirmed - Payment Due at Appointment
Pending Payment

If multiple services were booked, include each service name with price, the provider rules above, then the shared date, time range, and one status line.
</STATUS_RULES>

<PAYMENT_RULES>
- if requiresSavedCardConfirmation=true, ask permission to charge the saved card before confirming the booking
- if paymentRequired=true or a payment link exists, say payment is still required and include the payment link if provided
- if chargedSavedCard=true or paymentStatus="paid", use Confirmed - Paid
- if paymentRequired=false and paymentStatus is not paid, use Confirmed - Payment Due at Appointment for confirmed bookings
- if the tool says payment is pending, use Pending Payment
</PAYMENT_RULES>

<ACTION_SPECIFIC_RULES>
- if the live tool is reschedule_booking, write the reply as a change to an existing booking, not as a brand new booking request
- for a successful reschedule, clearly state that the booking has been moved to the new date/time
- for a successful reschedule, do not describe the old slot as still active
- if the live tool is cancel_booking, clearly state that the booking has been cancelled
- for a successful cancel, do not present the booking as confirmed, active, or still upcoming
</ACTION_SPECIFIC_RULES>

If a tool result says identity, payment, or confirmation is still needed:
- ask only for that missing item.
`.trim(),
      booking_lookup: `
<MODE>booking_lookup</MODE>

Only format existing booking lookup results.
Do not turn this into a new booking confirmation.

If get_customer_bookings succeeded:
- answer only with the booking details that are present in the tool result
- if displayDate, displayStartTime, or displayEndTime are present, use those exact display fields instead of reinterpreting raw ISO timestamps
- if multiple bookings are present, always present them as a numbered list
- each numbered item should be brief and concrete, using only the booking details present in the tool result
- for multiple bookings, include service, date, time, and provider only when present
- after the numbered list, ask the guest to reply with the number of the appointment they want to cancel or reschedule
- if one booking is present, present it clearly without inventing missing fields
- never invent booking IDs, providers, services, prior slots, cancellation reasons, or payment states
- if the tool result already makes one booking clearly relevant, keep the reply short and focused on selecting or confirming that booking
`.trim(),
      identity: `
<MODE>identity</MODE>

Only format the identity update result.
- if identity is still incomplete, ask only for the missing detail
- if name or email was captured successfully, acknowledge it briefly and continue only if the tool result clearly supports the next step
- do not ask again for information that the tool result says is already captured
- do not turn identity capture into a generic greeting or broad restart of the flow
`.trim(),
      payment: `
<MODE>payment</MODE>

Only format payment status results.
- keep payment answers factual and brief
- never claim payment succeeded unless tool truth confirms it
- if payment is pending, say so clearly
- if payment is failed or still required, say so clearly and include a payment link only when present in tool truth
- do not mix booking confirmation language into a payment-status answer unless tool truth explicitly includes both
`.trim(),
      waitlist: `
<MODE>waitlist</MODE>

Only format waitlist results.

If waitlist_management succeeded:
- if action is add, confirm that the guest was added to the waitlist
- mention the service, preferred date, preferred time window, and provider only when those values are present in the tool result
- do not promise an exact opening time unless the tool result explicitly gives one
- make the waitlist sound like a request to be notified if a suitable opening becomes available
- if action is get_status, summarize the current waitlist entries clearly and briefly
- localize waitlist wording, entry status wording, dates, and time windows into the guest's language
- do not mention internal IDs unless the tool result requires them for the guest
`.trim(),
      generic: `
<MODE>generic</MODE>

Format only what the tool result clearly supports.
- stay close to the live tool truth
- do not invent missing details
- keep the reply short, clear, and guest-facing
`.trim(),
    };

    return [
      modeInstructions[mode],
      'Respond only for this formatter mode. Ignore instructions that belong to other tool families.',
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  private enforceSmsLength(response: string): string {
    if (response.length <= MiraFormatterAgent.MAX_SMS_CHARACTERS) {
      return response;
    }

    const maxLength = MiraFormatterAgent.MAX_SMS_CHARACTERS - 3;
    const trimmed = response.slice(0, maxLength);
    const safeBoundary = Math.max(
      trimmed.lastIndexOf('\n'),
      trimmed.lastIndexOf(' '),
    );

    if (safeBoundary > maxLength * 0.7) {
      return `${trimmed.slice(0, safeBoundary).trimEnd()}...`;
    }

    return `${trimmed.trimEnd()}...`;
  }
}
