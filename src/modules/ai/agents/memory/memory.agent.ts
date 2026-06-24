import { Injectable, Logger } from '@nestjs/common';
import { Types } from 'mongoose';
import { LLMService, LLMMessage } from '../../llm/llm.service';
import { MemoryPromptBuilder } from './memory.prompt';
import type {
  MemoryExtractorInput,
  ExtractedMemory,
  MemoryConfidence,
} from './memory.types';
import type { MiraContext } from '../../context/context.service';
import { ContextService } from '../../context/context.service';
import { CustomersService } from '../../../customers/customers.service';

const MAX_MEMORY_TOKENS = 320;
const MIN_FIELD_CONFIDENCE = 0.65;

type MemoryUpdatePayload = {
  tone?: string;
  preferredTimeWindow?: string;
  preferredService?: string;
  preferredStaff?: string;
  preferredContactMethod?: string;
  communicationStyle?: string;
  bookingLeadTime?: string;
  budgetPreference?: string;
  preferredDays?: string[];
  visitGoals?: string[];
  avoidNotes?: string[];
  memoryNotes?: string[];
  inferredNeeds?: string[];
  painPoints?: string[];
  objections?: string[];
  decisionDrivers?: string[];
  engagementLevel?: string;
};

/**
 * Memory agent: extracts customer tone/preferences/behavior from interactions
 * and persists durable memory signals to the customer profile.
 */
@Injectable()
export class MemoryAgent {
  private readonly logger = new Logger(MemoryAgent.name);

  constructor(
    private llmService: LLMService,
    private customersService: CustomersService,
    private contextService: ContextService,
  ) {}

  async extract(input: MemoryExtractorInput): Promise<ExtractedMemory> {
    try {
      const systemPrompt = MemoryPromptBuilder.getSystemPrompt();
      const userContent = MemoryPromptBuilder.buildUserMessage(input);

      const messages: LLMMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ];

      const response = await this.llmService.chat(
        messages,
        undefined,
        'none',
        MAX_MEMORY_TOKENS,
        'memory',
      );

      const raw = (response.content ?? '').trim();
      if (!raw) return {};

      const parsed = this.parseJson(raw);
      if (!parsed || typeof parsed !== 'object') return {};
      return this.normalizeExtractedMemory(parsed as ExtractedMemory);
    } catch (err) {
      this.logger.warn('Memory extractor failed', err);
      return {};
    }
  }

  async extractAndSave(
    userMessage: string,
    assistantMessage: string,
    context: MiraContext,
    businessId: Types.ObjectId,
    toolResultsSummary?: string,
  ): Promise<void> {
    const customer = context.customer;
    if (!customer?._id) return;

    const previousMemory: ExtractedMemory = {
      tone: customer.tone,
      preferredTimeWindow: customer.preferredTimeWindow,
      preferredService: customer.preferredService,
      preferredStaff: customer.preferredStaff,
      preferredContactMethod: customer.preferredContactMethod,
      communicationStyle: customer.communicationStyle,
      bookingLeadTime: customer.bookingLeadTime,
      budgetPreference: customer.budgetPreference,
      preferredDays: customer.preferredDays,
      visitGoals: customer.visitGoals,
      avoidNotes: customer.avoidNotes,
      memoryNotes: customer.memoryNotes,
      inferredNeeds: customer.inferredNeeds,
      painPoints: customer.painPoints,
      objections: customer.objections,
      decisionDrivers: customer.decisionDrivers,
      engagementLevel: customer.engagementLevel,
    };

    const extracted = await this.extract({
      userMessage,
      assistantMessage,
      toolResultsSummary,
      previousMemory,
    });

    const merged = this.mergeMemory(previousMemory, extracted);
    if (Object.keys(merged).length === 0) return;

    try {
      await this.customersService.update(customer._id, merged, businessId);
      // this.contextService.clearCache(
      //   businessId,
      //   new Types.ObjectId(customer._id),
      // );
      this.logger.log('Customer memory updated');
    } catch (err) {
      this.logger.warn('Failed to persist customer memory', err);
    }
  }

  private mergeMemory(
    previous: ExtractedMemory,
    extracted: ExtractedMemory,
  ): MemoryUpdatePayload {
    const out: MemoryUpdatePayload = {};
    const confidence = extracted.confidence ?? {};

    this.mergeScalar(out, 'tone', previous.tone, extracted.tone, confidence);
    this.mergeScalar(
      out,
      'preferredTimeWindow',
      previous.preferredTimeWindow,
      extracted.preferredTimeWindow,
      confidence,
    );
    this.mergeScalar(
      out,
      'preferredService',
      previous.preferredService,
      extracted.preferredService,
      confidence,
    );
    this.mergeScalar(
      out,
      'preferredStaff',
      previous.preferredStaff,
      extracted.preferredStaff,
      confidence,
    );
    this.mergeScalar(
      out,
      'preferredContactMethod',
      previous.preferredContactMethod,
      extracted.preferredContactMethod,
      confidence,
    );
    this.mergeScalar(
      out,
      'communicationStyle',
      previous.communicationStyle,
      extracted.communicationStyle,
      confidence,
    );
    this.mergeScalar(
      out,
      'bookingLeadTime',
      previous.bookingLeadTime,
      extracted.bookingLeadTime,
      confidence,
    );
    this.mergeScalar(
      out,
      'budgetPreference',
      previous.budgetPreference,
      extracted.budgetPreference,
      confidence,
    );
    this.mergeScalar(
      out,
      'engagementLevel',
      previous.engagementLevel,
      extracted.engagementLevel,
      confidence,
    );

    this.mergeArray(
      out,
      'preferredDays',
      previous.preferredDays,
      extracted.preferredDays,
      confidence,
      7,
      true,
    );
    this.mergeArray(
      out,
      'visitGoals',
      previous.visitGoals,
      extracted.visitGoals,
      confidence,
      5,
    );
    this.mergeArray(
      out,
      'avoidNotes',
      previous.avoidNotes,
      extracted.avoidNotes,
      confidence,
      5,
    );
    this.mergeArray(
      out,
      'memoryNotes',
      previous.memoryNotes,
      extracted.memoryNotes,
      confidence,
      10,
    );
    this.mergeArray(
      out,
      'inferredNeeds',
      previous.inferredNeeds,
      extracted.inferredNeeds,
      confidence,
      10,
    );
    this.mergeArray(
      out,
      'painPoints',
      previous.painPoints,
      extracted.painPoints,
      confidence,
      10,
    );
    this.mergeArray(
      out,
      'objections',
      previous.objections,
      extracted.objections,
      confidence,
      10,
    );
    this.mergeArray(
      out,
      'decisionDrivers',
      previous.decisionDrivers,
      extracted.decisionDrivers,
      confidence,
      10,
    );

    return out;
  }

  private mergeScalar(
    out: MemoryUpdatePayload,
    key: keyof MemoryUpdatePayload & keyof MemoryConfidence,
    previousValue?: string,
    extractedValue?: string,
    confidence?: MemoryConfidence,
  ) {
    const candidate =
      extractedValue &&
      this.acceptByConfidence(confidence?.[key]) &&
      extractedValue.trim()
        ? extractedValue.trim()
        : undefined;

    if (candidate) {
      out[key] = candidate as never;
      return;
    }
    if (previousValue?.trim()) {
      out[key] = previousValue.trim() as never;
    }
  }

  private mergeArray(
    out: MemoryUpdatePayload,
    key:
      | 'preferredDays'
      | 'visitGoals'
      | 'avoidNotes'
      | 'memoryNotes'
      | 'inferredNeeds'
      | 'painPoints'
      | 'objections'
      | 'decisionDrivers',
    previous: string[] | undefined,
    extracted: string[] | undefined,
    confidence: MemoryConfidence | undefined,
    maxItems: number,
    forceLowerCase = false,
  ) {
    const prev = this.normalizeStringArray(previous, maxItems, forceLowerCase);
    const next = this.acceptByConfidence(confidence?.[key])
      ? this.normalizeStringArray(extracted, maxItems, forceLowerCase)
      : [];
    const merged = this.dedupe([...prev, ...next]).slice(0, maxItems);
    if (merged.length > 0) {
      out[key] = merged;
    }
  }

  private acceptByConfidence(score?: number): boolean {
    if (score == null) return true;
    return score >= MIN_FIELD_CONFIDENCE;
  }

  private normalizeExtractedMemory(
    extracted: ExtractedMemory,
  ): ExtractedMemory {
    return {
      tone: this.normalizeSingleText(extracted.tone, 80),
      preferredTimeWindow: this.normalizeSingleText(
        extracted.preferredTimeWindow,
        80,
      ),
      preferredService: this.normalizeSingleText(
        extracted.preferredService,
        80,
      ),
      preferredStaff: this.normalizeSingleText(extracted.preferredStaff, 80),
      preferredContactMethod: this.normalizeSingleText(
        extracted.preferredContactMethod,
        80,
      ),
      communicationStyle: this.normalizeSingleText(
        extracted.communicationStyle,
        80,
      ),
      bookingLeadTime: this.normalizeSingleText(extracted.bookingLeadTime, 80),
      budgetPreference: this.normalizeSingleText(
        extracted.budgetPreference,
        80,
      ),
      preferredDays: this.normalizeStringArray(extracted.preferredDays, 7),
      visitGoals: this.normalizeStringArray(extracted.visitGoals, 5),
      avoidNotes: this.normalizeStringArray(extracted.avoidNotes, 5),
      memoryNotes: this.normalizeStringArray(extracted.memoryNotes, 10),
      inferredNeeds: this.normalizeStringArray(extracted.inferredNeeds, 10),
      painPoints: this.normalizeStringArray(extracted.painPoints, 10),
      objections: this.normalizeStringArray(extracted.objections, 10),
      decisionDrivers: this.normalizeStringArray(extracted.decisionDrivers, 10),
      engagementLevel: this.normalizeSingleText(extracted.engagementLevel, 80),
      confidence: this.normalizeConfidence(extracted.confidence),
    };
  }

  private normalizeSingleText(
    value?: string,
    maxLen = 120,
  ): string | undefined {
    if (!value) return undefined;
    const v = value.replace(/\s+/g, ' ').trim();
    if (!v) return undefined;
    return v.slice(0, maxLen);
  }

  private normalizeStringArray(
    items: string[] | undefined,
    maxItems: number,
    forceLowerCase = false,
  ): string[] {
    if (!items?.length) return [];
    const normalized = items
      .map((item) => this.normalizeSingleText(item, 120))
      .filter((v): v is string => !!v)
      .map((v) => (forceLowerCase ? v.toLowerCase() : v));
    return this.dedupe(normalized).slice(0, maxItems);
  }

  private dedupe(items: string[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of items) {
      const key = item.toLowerCase().trim();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item.trim());
    }
    return out;
  }

  private normalizeConfidence(
    confidence?: MemoryConfidence,
  ): MemoryConfidence | undefined {
    if (!confidence) return undefined;
    const out: MemoryConfidence = {};
    const keys = Object.keys(confidence) as Array<keyof MemoryConfidence>;
    for (const key of keys) {
      const raw = confidence[key];
      if (raw == null) continue;
      const value = Number(raw);
      if (Number.isNaN(value)) continue;
      out[key] = Math.max(0, Math.min(1, value));
    }
    return Object.keys(out).length ? out : undefined;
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
}
