import { Injectable, Logger } from '@nestjs/common';
import { Types } from 'mongoose';
import { LLMService, type LLMMessage } from '../../llm/llm.service';
import type {
  MiraModelUsageCall,
  MiraToolExecutionRecord,
  MiraVoiceRewriteInput,
} from '../../agents/mira/types/mira-agent.types';
import type { MiraContext } from '../../context/context.service';
import { VectorStyleService } from '../../vector-style/vector-style.service';
import { MiraTraceService } from './mira-trace.service';

const MAX_VOICE_REWRITE_TOKENS = 350;
const VOICE_CONVERSATION_WINDOW = 12;

type VoiceRewriteResult = {
  response: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  usageCalls?: MiraModelUsageCall[];
};

type VoiceFormattingOptions = {
  preserveGreeting?: boolean;
};

@Injectable()
export class MiraVoiceService {
  private readonly logger = new Logger(MiraVoiceService.name);

  constructor(
    private readonly llmService: LLMService,
    private readonly vectorStyleService: VectorStyleService,
    private readonly traceService: MiraTraceService,
  ) {}

  async rephrase(input: MiraVoiceRewriteInput): Promise<VoiceRewriteResult> {
    const voiceStartedAt = Date.now();
    const draft = (input.draftReply ?? '').trim();
    if (!draft) {
      return {
        response: input.draftReply,
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      };
    }

    const bypassReason = this.resolveVoiceRewriteBypassReason(input, draft);
    if (bypassReason) {
      const bypassedDraft =
        bypassReason === 'structured_content'
          ? this.applyStructuredContentTonePolish(draft)
          : draft;
      const bypassedResponse = this.applyStructuredContentTonePolish(
        this.applyAiSettingsFormatting(
          bypassedDraft,
          input.context,
          input.priorMessages,
          { preserveGreeting: bypassReason === 'greeting' },
        ),
      );
      this.traceService.logVoiceRewrite({
        references: 0,
        bypassReason,
        startedAt: new Date(voiceStartedAt).toISOString(),
        finishedAt: new Date().toISOString(),
        durationMs: Date.now() - voiceStartedAt,
      });
      this.traceService.logVoiceResponse({
        path: `${bypassReason}_passthrough`,
        draftPreview: this.previewText(draft),
        finalPreview: this.previewText(bypassedResponse),
      });
      return {
        response: bypassedResponse,
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      };
    }

    const preferredOverride = await this.loadPreferredOverride(
      input.businessId,
      input.userMessage,
      draft,
    );
    if (
      preferredOverride?.response?.trim() &&
      !this.isSimpleGreeting(input.userMessage) &&
      !this.shouldBypassPreferredOverride(input, draft)
    ) {
      const preserveGreeting =
        this.isSimpleGreeting(input.userMessage) &&
        this.startsWithGreeting(preferredOverride.response);
      const formattedOverride = this.applyAiSettingsFormatting(
        preferredOverride.response,
        input.context,
        input.priorMessages,
        { preserveGreeting },
      );
      this.traceService.logVoiceRewrite({
        references: 0,
        preferredOverride: true,
        overrideScore: preferredOverride.score,
        startedAt: new Date(voiceStartedAt).toISOString(),
        finishedAt: new Date().toISOString(),
        durationMs: Date.now() - voiceStartedAt,
      });
      this.traceService.logVoiceResponse({
        path: 'preferred_override',
        draftPreview: this.previewText(draft),
        finalPreview: this.previewText(
          formattedOverride || preferredOverride.response,
        ),
      });
      return {
        response: formattedOverride || preferredOverride.response,
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      };
    }

    const preserveGreeting = this.isSimpleGreeting(input.userMessage);
    const rewriteSeed = this.resolveRewriteSeed(input, draft);
    const styleReferencesStartedAt = Date.now();
    const styleReferences = await this.loadStyleReferences(
      input.businessId,
      input.userMessage,
      rewriteSeed,
    );
    const promptBuildStartedAt = Date.now();
    const prompt = this.buildPrompt(input, rewriteSeed, styleReferences);
    this.traceService.logVoiceRewrite({
      phase: 'prompt_built',
      promptChars: prompt.length,
      draftChars: draft.length,
      references: styleReferences.length,
      styleReferencesDurationMs:
        promptBuildStartedAt - styleReferencesStartedAt,
      startedAt: new Date(promptBuildStartedAt).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs: Date.now() - promptBuildStartedAt,
    });

    try {
      const rewriteStartedAt = Date.now();
      const response = await this.llmService.chat(
        [{ role: 'user', content: prompt }],
        undefined,
        'none',
        MAX_VOICE_REWRITE_TOKENS,
        'voice',
      );

      const raw = (response.content ?? '').trim();
      const xmlMatch = this.extractRephrasedMessageFromXml(raw);
      const rewritten = xmlMatch || this.stripWrappingQuotes(raw);
      const safeRewrite =
        response.finishReason === 'length' ? rewriteSeed : rewritten;
      const formatted = this.applyAiSettingsFormatting(
        safeRewrite || rewriteSeed,
        input.context,
        input.priorMessages,
        { preserveGreeting },
      );

      this.traceService.logVoiceRewrite({
        references: styleReferences.length,
        greetingSeed: rewriteSeed !== draft,
        usedXmlEnvelope: !!xmlMatch,
        bypassedPartialRewrite: response.finishReason === 'length',
        totalTokens: response.usage.totalTokens,
        llmStartedAt: new Date(rewriteStartedAt).toISOString(),
        llmFinishedAt: new Date().toISOString(),
        llmDurationMs: Date.now() - rewriteStartedAt,
        totalDurationMs: Date.now() - voiceStartedAt,
      });
      const safeFormatted = this.applyStructuredContentTonePolish(
        formatted || rewriteSeed,
      );
      const rewriteStartedAtDate = new Date(rewriteStartedAt);
      const rewriteFinishedAtDate = new Date();
      this.traceService.logVoiceResponse({
        path: 'rewrite',
        draftPreview: this.previewText(draft),
        finalPreview: this.previewText(safeFormatted),
      });

      return {
        response: safeFormatted,
        usage: response.usage,
        usageCalls: [
          {
            agent: 'voice',
            phase: 'voice_rewrite',
            provider: response.usage.provider,
            model: response.usage.model,
            startedAt: rewriteStartedAtDate,
            finishedAt: rewriteFinishedAtDate,
            promptTokens: response.usage.promptTokens,
            completionTokens: response.usage.completionTokens,
            totalTokens: response.usage.totalTokens,
            durationMs: response.usage.durationMs,
            finishReason: response.finishReason,
            status: 'success',
          },
        ],
      };
    } catch (error) {
      this.logger.warn(
        'Runtime voice rewrite failed, using draft response',
        error,
      );
      this.traceService.logVoiceRewrite({
        references: styleReferences.length,
        failed: true,
        finishedAt: new Date().toISOString(),
        totalDurationMs: Date.now() - voiceStartedAt,
      });
      this.traceService.logVoiceResponse({
        path: 'rewrite_fallback',
        draftPreview: this.previewText(draft),
        finalPreview: this.previewText(
          this.applyAiSettingsFormatting(
            rewriteSeed,
            input.context,
            input.priorMessages,
            { preserveGreeting },
          ),
        ),
      });
      return {
        response: this.applyStructuredContentTonePolish(
          this.applyAiSettingsFormatting(
            rewriteSeed,
            input.context,
            input.priorMessages,
            { preserveGreeting },
          ),
        ),
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      };
    }
  }

  private async loadStyleReferences(
    businessId: Types.ObjectId | undefined,
    userMessage: string,
    draftReply: string,
  ): Promise<string[]> {
    if (!businessId) return [];
    const query = [userMessage, draftReply]
      .map((value) => (value ?? '').trim())
      .filter(Boolean)
      .join(' ');
    if (!query) return [];

    try {
      return (
        await this.vectorStyleService.getExampleReplies(businessId, query)
      ).slice(0, 2);
    } catch (error) {
      this.logger.log('Voice rewrite could not load style references', error);
      return [];
    }
  }

  private async loadPreferredOverride(
    businessId: Types.ObjectId | undefined,
    userMessage: string,
    draftReply: string,
  ): Promise<{ response: string; score: number } | undefined> {
    if (!businessId) return undefined;

    try {
      const primary = await this.vectorStyleService.getPreferredOverrideForTurn(
        businessId,
        userMessage,
        draftReply,
      );
      if (primary?.response?.trim()) {
        return primary;
      }

      return undefined;
    } catch (error) {
      this.logger.log('Voice rewrite could not load preferred override', error);
      return undefined;
    }
  }

  private resolveRewriteSeed(
    input: MiraVoiceRewriteInput,
    draftReply: string,
  ): string {
    const greetingSeed = this.buildGreetingSeed(input);
    if (greetingSeed) {
      return greetingSeed;
    }

    return draftReply;
  }

  private buildGreetingSeed(input: MiraVoiceRewriteInput): string | undefined {
    if (!this.isSimpleGreeting(input.userMessage)) {
      return undefined;
    }

    const greetingOverride = this.buildBuiltInGreetingSeed(
      input.context.business.name,
    );
    if (!greetingOverride) {
      return undefined;
    }

    const specificGreeting = this.extractSpecificGreeting(input.userMessage);
    if (specificGreeting) {
      return this.applySpecificGreeting(greetingOverride, specificGreeting);
    }

    return greetingOverride;
  }

  private buildBuiltInGreetingSeed(businessName: string): string {
    const normalized = businessName.trim();
    const possessive = normalized
      ? normalized.endsWith('s')
        ? `${normalized}'`
        : `${normalized}'s`
      : 'the business';

    return `Hi - I'm Mira, ${possessive} personal assistant. How can I help?`;
  }

  private buildPrompt(
    input: MiraVoiceRewriteInput,
    rewriteSeed: string,
    styleReferences: string[],
  ): string {
    const specificGreeting = this.extractSpecificGreeting(input.userMessage);
    const customer = input.context.customer;
    const customerSignals: string[] = [];
    if (customer?.tone)
      customerSignals.push(`preferred tone: ${customer.tone}`);
    if (customer?.communicationStyle) {
      customerSignals.push(
        `communication style: ${customer.communicationStyle}`,
      );
    }
    if (customer?.preferredTimeWindow) {
      customerSignals.push(
        `preferred time window: ${customer.preferredTimeWindow}`,
      );
    }
    if (customer?.preferredDays?.length) {
      customerSignals.push(
        `preferred days: ${customer.preferredDays.slice(0, 3).join(', ')}`,
      );
    }
    if (customer?.memoryNotes?.length) {
      customerSignals.push(...customer.memoryNotes.slice(0, 3));
    }

    const recentConversation = this.formatConversation(input.priorMessages);
    const hasPriorAssistantMessage = (input.priorMessages ?? []).some(
      (message) => message.role === 'assistant',
    );
    const runtimeWarnings = this.buildRuntimeWarnings(
      input.toolExecutions ?? [],
    );
    const styleExamples = styleReferences.length
      ? styleReferences
          .map((message, index) => `Example ${index + 1}: ${message}`)
          .join('\n')
      : '';
    const compactContext = [
      customerSignals.length
        ? `Customer notes: ${customerSignals.join('; ')}`
        : '',
      recentConversation ? `Recent context:\n${recentConversation}` : '',
      runtimeWarnings ? `Runtime warnings:\n${runtimeWarnings}` : '',
      styleExamples ? `Style references:\n${styleExamples}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    return `
You are polishing a draft SMS reply for ${input.context.business.name}.
Your job is only to lightly rephrase the draft so it sounds natural, warm, and aligned with the business tone.
Do not change the logic, facts, promises, booking state, payment state, services, prices, dates, or times.
Preserve the language of the draft reply. Do not translate it into another language.
If the user explicitly asked to switch language and the draft already follows that request, preserve that language.
If the draft includes official business names, service names, category names, provider names, URLs, phone numbers, email addresses, prices, payment links, booking IDs, or other canonical values, keep those values exactly as written.

If the draft contains a booking confirmation block, a numbered list, service options, categories, or availability choices:
- keep the structure exactly the same
- do not shorten it
- do not turn it into a paragraph
- only make minimal wording cleanup if truly needed

Business tone: hospitality
Business instructions: use Mira's built-in hospitality behavior
Conversation stage: ${hasPriorAssistantMessage ? 'ongoing' : 'first assistant reply'}
Specific greeting from user: ${specificGreeting || 'None'}

Draft reply:
${rewriteSeed}

User message:
${input.userMessage}

${compactContext ? `${compactContext}\n` : ''}

Rules:
- Preserve every fact exactly.
- Preserve the draft's language exactly; polish wording without translating.
- Do not change booking/payment truth.
- Keep confirmations as confirmations.
- Keep numbered lists and availability layouts exactly intact.
- Do not remove, reorder, shorten, or summarize options or slots.
- Keep the reply natural and hospitality-focused.
- Do not add scripted reply instructions, quoted phrases to copy, or parenthetical examples.
- If the draft invites a choice, keep it flexible and human.
- If the first assistant reply is clearly transactional, do not add a greeting unless the draft already truly needs one.
- Mirror a specific greeting family from the user when appropriate.
- Output plain text only for SMS-style chat.

Return the final message inside XML tags exactly like this:
<rephrased_message>
your rewritten message here
</rephrased_message>
    `.trim();
  }

  private shouldBypassPreferredOverride(
    input: MiraVoiceRewriteInput,
    draftReply: string,
  ): boolean {
    return !!this.resolveVoiceRewriteBypassReason(input, draftReply);
  }

  private resolveVoiceRewriteBypassReason(
    input: MiraVoiceRewriteInput,
    draftReply: string,
  ):
    | 'greeting'
    | 'confirmation'
    | 'structured_content'
    | 'transaction_result'
    | 'short_operational'
    | undefined {
    if (this.isSimpleGreeting(input.userMessage)) {
      return 'greeting';
    }

    if (this.isBookingConfirmationDraft(draftReply)) {
      return 'confirmation';
    }

    if (
      this.hasStructuredChoiceList(draftReply) ||
      this.hasMultipleAvailabilityOptions(draftReply)
    ) {
      return 'structured_content';
    }

    const hasTransactionalResult = (input.toolExecutions ?? []).some(
      (execution) => {
        if (!execution.result?.success) {
          return false;
        }

        if (
          ['schedule_booking', 'reschedule_booking', 'cancel_booking'].includes(
            execution.name,
          )
        ) {
          return true;
        }

        if (execution.name !== 'check_payment_status') {
          return false;
        }

        const data = this.asRecord(execution.result.data);
        return data?.paid === true;
      },
    );

    if (hasTransactionalResult) {
      return 'transaction_result';
    }

    if (this.isShortOperationalReply(input, draftReply)) {
      return 'short_operational';
    }

    return undefined;
  }

  private isBookingConfirmationDraft(text: string): boolean {
    const normalized = (text ?? '').trim();
    if (!normalized) {
      return false;
    }

    const statusPattern =
      /\bconfirmed\s*[-:]\s*(paid|payment due at appointment)\b|\bpending payment\b/i;
    const datePattern =
      /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday),?\s+[a-z]+\s+\d{1,2}(?:st|nd|rd|th)?\b/i;
    const timeRangePattern =
      /\b\d{1,2}:\d{2}\s*(am|pm)\s*[-–]\s*\d{1,2}:\d{2}\s*(am|pm)\b/i;

    return (
      statusPattern.test(normalized) &&
      datePattern.test(normalized) &&
      timeRangePattern.test(normalized)
    );
  }

  private formatConversation(priorMessages: LLMMessage[] | undefined): string {
    const rows = (priorMessages ?? []).slice(-VOICE_CONVERSATION_WINDOW);
    if (!rows.length) return '';

    return rows
      .map((message) => {
        const label = message.role === 'assistant' ? 'Assistant' : 'User';
        return `${label}: ${message.content}`;
      })
      .join('\n');
  }

  private buildRuntimeWarnings(
    toolExecutions: MiraToolExecutionRecord[],
  ): string {
    const warnings: string[] = [];

    for (const execution of toolExecutions) {
      if (!execution.result?.success) continue;

      if (
        ['schedule_booking', 'reschedule_booking', 'cancel_booking'].includes(
          execution.name,
        )
      ) {
        const data = this.asRecord(execution.result.data);
        const paymentRequired = data?.paymentRequired === true;
        const requiresSavedCardConfirmation =
          data?.requiresSavedCardConfirmation === true;
        const chargedSavedCard = data?.chargedSavedCard === true;

        if (execution.name === 'schedule_booking' && requiresSavedCardConfirmation) {
          warnings.push(
            'A saved card is available, but the customer must approve the charge first. Do not say the booking is confirmed or paid yet.',
          );
        } else if (execution.name === 'schedule_booking' && paymentRequired) {
          warnings.push(
            'A booking was created but payment is still required. Send the payment link flow clearly and do not say it is fully confirmed unless payment is verified.',
          );
        } else if (execution.name === 'schedule_booking' && chargedSavedCard) {
          warnings.push(
            'The saved card was charged successfully. The reply should reflect that the booking is paid and confirmed.',
          );
        } else if (execution.name === 'schedule_booking') {
          warnings.push(
            'The booking was successfully created. Keep the final reply as a real confirmation block with service, date, time range, and booking status. Do not rewrite it into placeholder language or future-tense setup wording.',
          );
        } else if (execution.name === 'reschedule_booking') {
          warnings.push(
            'A booking was rescheduled. Make sure the reply reflects a change to an existing booking, not a brand new booking.',
          );
        } else if (execution.name === 'cancel_booking') {
          warnings.push(
            'A booking was cancelled. Do not describe it as still active.',
          );
        }
      }

      if (execution.name === 'check_payment_status') {
        const data = this.asRecord(execution.result.data);
        if (data?.paid === true) {
          warnings.push(
            'Payment has been verified. It is safe to say the booking is confirmed.',
          );
        } else if (data?.paid === false) {
          warnings.push(
            'Payment has not been received yet. Do not say the booking is confirmed.',
          );
        }
      }
    }

    return warnings.join('\n');
  }

  private extractRephrasedMessageFromXml(value: string): string | undefined {
    if (!value) return undefined;
    const match = value.match(
      /<rephrased_message>\s*([\s\S]*?)\s*<\/rephrased_message>/i,
    );
    const extracted = match?.[1]?.trim();
    return extracted || undefined;
  }

  private stripWrappingQuotes(value: string): string {
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      return value.slice(1, -1).trim();
    }
    return value;
  }

  private applyAiSettingsFormatting(
    reply: string,
    context: MiraContext,
    priorMessages?: LLMMessage[],
    options?: VoiceFormattingOptions,
  ): string {
    let out = (reply ?? '').trim();
    if (!out) return reply;
    const hasPriorAssistantMessage = (priorMessages ?? []).some(
      (message) => message.role === 'assistant',
    );

    if (context.aiSettings.useEmojis === false) {
      out = this.stripCommonEmojis(out);
    }

    out = this.normalizeUserFacingTimes(out);
    const formattedAvailability = this.formatAvailabilityForSms(out);
    const availabilityFormatted = formattedAvailability !== out;
    out = formattedAvailability;
    const preserveStructuredContent =
      this.hasStructuredChoiceList(out) ||
      this.hasMultipleAvailabilityOptions(out);

    const responseLength = (context.aiSettings.responseLength || 'medium')
      .toLowerCase()
      .trim();
    if (!availabilityFormatted && !preserveStructuredContent) {
      if (responseLength === 'short') {
        out = this.limitSentences(out, 2);
      } else if (responseLength !== 'long') {
        out = this.limitSentences(out, 4);
      }
    }

    const customerName = (context.customer?.name ?? '').trim();
    const canGreetByName =
      context.aiSettings.alwaysGreetByName &&
      !!customerName &&
      customerName.toLowerCase() !== 'guest' &&
      !hasPriorAssistantMessage;

    if (canGreetByName && !this.startsWithGreeting(out)) {
      out = `Hi ${customerName}, ${out.charAt(0).toLowerCase()}${out.slice(1)}`;
    }

    if (hasPriorAssistantMessage && !options?.preserveGreeting) {
      out = this.stripLeadingGreeting(out);
    }

    return out.trim();
  }

  private formatAvailabilityForSms(text: string): string {
    if (!text || this.isBookingConfirmationDraft(text)) {
      return text;
    }

    const lines = (text ?? '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return text;
    }

    const dayLinePattern =
      /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?:,\s*|\s+)?(?:\(([^)]+)\)|([A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?))?\s*[-:]\s*(.+)$/i;

    const dayEntries = lines.map((line) => {
      const match = line.match(dayLinePattern);
      if (!match) {
        return undefined;
      }

      const day = this.toTitleCase(match[1]);
      const dateLabel = (match[2] || match[3] || '').trim();
      const detail = match[4].trim();

      return {
        original: line,
        heading: dateLabel ? `${day}, ${dateLabel}` : day,
        detail,
      };
    });

    if (!dayEntries.some(Boolean)) {
      return text;
    }

    const headerLines: string[] = [];
    const trailingLines: string[] = [];
    const formattedDayBlocks: string[] = [];
    let seenDayEntry = false;

    for (let index = 0; index < lines.length; index++) {
      const entry = dayEntries[index];
      if (!entry) {
        if (!seenDayEntry) {
          headerLines.push(lines[index]);
        } else {
          trailingLines.push(lines[index]);
        }
        continue;
      }

      seenDayEntry = true;
      const ranges = this.splitAvailabilityDetail(entry.detail);
      const blockLines = [entry.heading];

      if (ranges.length === 0) {
        blockLines.push(entry.detail);
      } else {
        blockLines.push(...ranges);
      }

      formattedDayBlocks.push(blockLines.join('\n'));
    }

    if (formattedDayBlocks.length === 0) {
      return text;
    }

    const sections = [
      headerLines.join('\n').trim(),
      formattedDayBlocks.join('\n\n').trim(),
      trailingLines.join('\n').trim(),
    ].filter(Boolean);

    return sections.join('\n\n').trim();
  }

  private splitAvailabilityDetail(detail: string): string[] {
    const normalized = detail.trim();
    if (!normalized) {
      return [];
    }

    if (/^no openings\b/i.test(normalized)) {
      return ['No openings'];
    }

    return normalized
      .split(/\s*,\s*/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) =>
        part.replace(
          /\b(\d{1,2}:\d{2}\s*(?:am|pm))\s+to\s+(\d{1,2}:\d{2}\s*(?:am|pm))\b/i,
          '$1 - $2',
        ),
      );
  }

  private toTitleCase(value: string): string {
    return value.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  }

  private startsWithGreeting(text: string): boolean {
    return /^(hi|hello|hey|good morning|good afternoon|good evening|good day)\b/i.test(
      text.trim(),
    );
  }

  private isSimpleGreeting(text: string): boolean {
    return /^(hi|hello|hey|yo|hi there|hello there|good morning|good afternoon|good evening|good day)[!.? ]*$/i.test(
      (text ?? '').trim(),
    );
  }

  private stripCommonEmojis(text: string): string {
    return text.replace(
      /[\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{27BF}]/gu,
      '',
    );
  }

  private stripLeadingGreeting(text: string): string {
    return text.replace(
      /^(?:hi|hello|hey|good morning|good afternoon|good evening|good day)(?:\s+[A-Za-z][A-Za-z'-]*)?,?\s+/i,
      '',
    );
  }

  private extractSpecificGreeting(text: string): string | undefined {
    const normalized = (text ?? '').trim().toLowerCase();
    if (!normalized) {
      return undefined;
    }

    if (normalized.startsWith('good morning')) {
      return 'Good morning';
    }
    if (normalized.startsWith('good afternoon')) {
      return 'Good afternoon';
    }
    if (normalized.startsWith('good evening')) {
      return 'Good evening';
    }
    if (normalized.startsWith('good day')) {
      return 'Good day';
    }

    return undefined;
  }

  private applySpecificGreeting(text: string, greeting: string): string {
    const trimmed = (text ?? '').trim();
    if (!trimmed) {
      return greeting;
    }

    if (this.startsWithGreeting(trimmed)) {
      return trimmed.replace(
        /^(?:hi|hello|hey|good morning|good afternoon|good evening|good day)\b/i,
        greeting,
      );
    }

    return `${greeting}. ${trimmed}`;
  }

  private previewText(value: string): string {
    const normalized = (value ?? '').replace(/\s+/g, ' ').trim();
    return normalized.length > 240
      ? `${normalized.slice(0, 237)}...`
      : normalized;
  }

  private normalizeUserFacingTimes(text: string): string {
    return text.replace(
      /\b([01]?\d|2[0-3]):([0-5]\d)(?:\s*([APap])\.?\s*([Mm])\.?)?\b/g,
      (_match, h, m, p1, p2) => {
        if (p1 && p2) {
          return `${h}:${m}${String(p1).toLowerCase()}${String(p2).toLowerCase()}`;
        }

        const hour = Number(h);
        if (Number.isNaN(hour)) {
          return `${h}:${m}`;
        }
        const period = hour >= 12 ? 'pm' : 'am';
        const hour12 = hour % 12 === 0 ? 12 : hour % 12;
        return `${hour12}:${m}${period}`;
      },
    );
  }

  private hasStructuredChoiceList(text: string): boolean {
    const normalized = (text ?? '').trim();
    if (!normalized) {
      return false;
    }

    if (/(?:^|\n)\s*\d+\.\s+\S/m.test(normalized)) {
      return true;
    }

    return /\b1\.\s+\S[\s\S]{0,1600}\b2\.\s+\S/i.test(normalized);
  }

  private hasMultipleAvailabilityOptions(text: string): boolean {
    const normalized = (text ?? '').trim();
    if (!normalized) {
      return false;
    }

    const timeMatches =
      normalized.match(/\b(?:[1-9]|1[0-2]):[0-5]\d(?:am|pm)\b/gi) ?? [];
    if (timeMatches.length >= 2) {
      return true;
    }

    return /\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun)\b/i.test(
      normalized,
    );
  }

  private isShortOperationalReply(
    input: MiraVoiceRewriteInput,
    draftReply: string,
  ): boolean {
    const normalized = (draftReply ?? '').trim();
    if (!normalized || normalized.length > 220) {
      return false;
    }

    if (normalized.includes('\n')) {
      return false;
    }

    if (/[!?]$/.test(normalized)) {
      return false;
    }

    return !this.startsWithGreeting(normalized);
  }

  private limitSentences(text: string, maxSentences: number): string {
    const parts = text
      .split(/(?<=[.!?])\s+/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length <= maxSentences) return text;
    return parts.slice(0, maxSentences).join(' ');
  }

  private asRecord(value: unknown): Record<string, unknown> | undefined {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return undefined;
    }
    return value as Record<string, unknown>;
  }

  private applyStructuredContentTonePolish(text: string): string {
    let out = (text ?? '').trim();
    if (!out) {
      return out;
    }

    out = out.replace(
      /\bIf you'd like the same service as last time \(([^)]+)\), just say "same as last time" and I'll pull availability([^.]*)\./i,
      "If you'd like the same service as last time ($1), just let me know and I'll pull availability$2.",
    );

    out = out.replace(
      /\bIf one fits,\s*tell me the number or the service name and I'll check availability([^.]*)\./i,
      "If one feels right, feel free to let me know which one you have in mind, or ask me anything you'd like, and I'll take it from there.",
    );

    out = out.replace(
      /\bSend the number or the service name and I'll check availability([^.]*)\./i,
      "If one feels right, feel free to let me know which one you have in mind, or ask me anything you'd like, and I'll take it from there.",
    );

    out = out.replace(
      /\bReply\s+"[^"]+"\s+and I'll[^.]*\./gi,
      "If that feels right, just let me know in whatever way feels easiest, and I'll take it from there.",
    );

    out = out.replace(
      /\bReply like\s+"[^"]+"\s+and I'll[^.]*\./gi,
      "If you'd like to move forward, feel free to tell me what works for you in your own words, and I'll take care of the rest.",
    );

    out = out.replace(
      /\bIf one of those fits,\s*tell me the exact day and time you'd like\s*\(for example,[^)]+\)\s*and I'll book it for you\./i,
      "If one of those fits, feel free to let me know which day and time works best for you, and I'll take care of it.",
    );

    out = out.replace(/\(for example,[^)]+\)/gi, '');

    out = out.replace(
      /\bIf one stands out, feel free to send the name or the number and I'll take it from there\./i,
      "If one feels right, feel free to let me know which one you have in mind, or ask me anything you'd like, and I'll take it from there.",
    );

    return out.trim();
  }
}
