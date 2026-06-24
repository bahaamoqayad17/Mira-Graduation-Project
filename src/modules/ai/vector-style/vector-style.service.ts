import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { randomUUID } from 'crypto';
import { EmbeddingsService } from './embeddings.service';
import { QdrantPayloadCondition, QdrantService } from './qdrant.service';
import { ContextService } from '../context/context.service';

export const EXAMPLE_REPLIES_LIMIT = 5;
export const MIN_SCORE_THRESHOLD = 0.5;
const EXAMPLE_CACHE_TTL_MS = 10 * 60 * 1000;
const PREFERRED_OVERRIDE_CACHE_TTL_MS = 5 * 60 * 1000;
const PREFERRED_OVERRIDE_SCORE_THRESHOLD = 0.82;
const STYLE_VECTOR_FILTER: QdrantPayloadCondition = {
  key: 'type',
  match: { any: ['preferred', 'import'] },
};
const PREFERRED_VECTOR_FILTER: QdrantPayloadCondition = {
  key: 'type',
  match: { value: 'preferred' },
};

type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

export type PreferredResponseInput = {
  userMessage: string;
  originalResponse: string;
  preferredResponse: string;
};

export type ImportMessageInput = {
  role?: 'user' | 'assistant';
  content?: string;
  sender?: 'customer' | 'business';
  message?: string;
};

@Injectable()
export class VectorStyleService {
  private readonly logger = new Logger(VectorStyleService.name);
  private readonly exampleRepliesCache = new Map<
    string,
    CacheEntry<string[]>
  >();
  private readonly preferredOverrideCache = new Map<
    string,
    CacheEntry<{ response: string; score: number } | null>
  >();

  constructor(
    private qdrantService: QdrantService,
    private embeddingsService: EmbeddingsService,
    private readonly contextService: ContextService,
  ) {}

  /**
   * Ingest a preferred-response correction. Embeds the user message (or user + original) and stores preferredResponse in payload.
   */
  async ingestPreferred(
    businessId: Types.ObjectId,
    input: PreferredResponseInput,
  ): Promise<{ id: string }> {
    if (
      !this.qdrantService.isAvailable() ||
      !this.embeddingsService.isAvailable()
    ) {
      this.logger.warn('Qdrant or Embeddings not available; skipping ingest');
      return { id: '' };
    }
    const bid = businessId.toString();
    const queryText =
      [input.userMessage, input.originalResponse].filter(Boolean).join(' ') ||
      input.preferredResponse;
    const vector = await this.embeddingsService.embed(queryText);
    if (!vector) {
      this.logger.warn('Embedding failed for preferred response');
      return { id: '' };
    }
    const id = randomUUID();
    await this.qdrantService.upsert(bid, [
      {
        id,
        vector,
        payload: {
          businessId: bid,
          type: 'preferred',
          userMessage: input.userMessage,
          originalResponse: input.originalResponse,
          preferredResponse: input.preferredResponse,
          createdAt: new Date().toISOString(),
        },
      },
    ]);
    this.invalidateBusinessCaches(bid);
    this.contextService.clearCache(businessId);
    this.logger.log(`Ingested preferred response for business ${bid}`);
    return { id };
  }

  /**
   * Get all messages (preferred + import) for the business from the vector DB.
   */
  async getAllMessages(businessId: Types.ObjectId): Promise<
    Array<{
      id: string;
      type: 'preferred' | 'import';
      userMessage?: string;
      originalResponse?: string;
      preferredResponse?: string;
      content?: string;
      createdAt?: string;
    }>
  > {
    if (!this.qdrantService.isAvailable()) return [];
    const bid = businessId.toString();
    const points = await this.qdrantService.scrollByBusinessId(bid, 500, [
      STYLE_VECTOR_FILTER,
    ]);
    return points.map((p) => {
      const pl = p.payload;
      const type = (pl?.type as string) === 'import' ? 'import' : 'preferred';
      return {
        id: p.id,
        type,
        userMessage: pl?.userMessage as string | undefined,
        originalResponse: pl?.originalResponse as string | undefined,
        preferredResponse: pl?.preferredResponse as string | undefined,
        content: pl?.content as string | undefined,
        createdAt: pl?.createdAt as string | undefined,
      };
    });
  }

  /**
   * Add one message (same shape as preferred response). Delegates to ingestPreferred.
   */
  async addMessage(
    businessId: Types.ObjectId,
    input: PreferredResponseInput,
  ): Promise<{ id: string }> {
    return this.ingestPreferred(businessId, input);
  }

  /**
   * Update an existing message by id. Re-embeds from merged payload and upserts the same point id.
   */
  async updateMessage(
    businessId: Types.ObjectId,
    messageId: string,
    input: {
      userMessage?: string;
      originalResponse?: string;
      preferredResponse?: string;
    },
  ): Promise<void> {
    if (
      !this.qdrantService.isAvailable() ||
      !this.embeddingsService.isAvailable()
    ) {
      this.logger.warn('Qdrant or Embeddings not available; cannot update');
      throw new NotFoundException('Vector DB or embeddings not available');
    }
    const bid = businessId.toString();
    const point = await this.qdrantService.getPointById(bid, messageId, [
      STYLE_VECTOR_FILTER,
    ]);
    if (!point) {
      throw new NotFoundException(`Message ${messageId} not found`);
    }
    const payload = point.payload;
    const type = (payload.type as string) === 'import' ? 'import' : 'preferred';
    const userMessage =
      input.userMessage !== undefined
        ? input.userMessage
        : ((payload.userMessage as string | undefined) ?? '');
    const originalResponse =
      input.originalResponse !== undefined
        ? input.originalResponse
        : ((payload.originalResponse as string | undefined) ?? '');
    const preferredResponse =
      input.preferredResponse !== undefined
        ? input.preferredResponse
        : ((payload.preferredResponse as string | undefined) ??
          (payload.content as string | undefined) ??
          '');
    const queryText =
      [userMessage, originalResponse].filter(Boolean).join(' ') ||
      preferredResponse;
    const vector = await this.embeddingsService.embed(queryText);
    if (!vector) {
      this.logger.warn('Embedding failed for update');
      throw new NotFoundException('Embedding failed');
    }
    const basePayload: Record<string, unknown> = {
      businessId: bid,
      type,
      userMessage,
      originalResponse,
      preferredResponse,
      createdAt: (payload.createdAt as string) ?? new Date().toISOString(),
    };
    if (type === 'import') {
      basePayload.content = preferredResponse;
    }
    await this.qdrantService.upsert(bid, [
      {
        id: messageId,
        vector,
        payload: basePayload,
      },
    ]);
    this.invalidateBusinessCaches(bid);
    this.contextService.clearCache(businessId);
    this.logger.log(`Updated message ${messageId} for business ${bid}`);
  }

  /**
   * Delete a message by id. Fails if not found or not owned by the business.
   */
  async deleteMessage(
    businessId: Types.ObjectId,
    messageId: string,
  ): Promise<void> {
    const bid = businessId.toString();
    const deleted = await this.qdrantService.deletePoint(bid, messageId, [
      STYLE_VECTOR_FILTER,
    ]);
    if (!deleted) {
      throw new NotFoundException(`Message ${messageId} not found`);
    }
    this.invalidateBusinessCaches(bid);
    this.contextService.clearCache(businessId);
  }

  /**
   * Get example replies for the humanizer: similar to the query (draft or user message). Returns text to inject into prompt.
   */
  async getExampleReplies(
    businessId: Types.ObjectId,
    query: string,
    limit: number = EXAMPLE_REPLIES_LIMIT,
  ): Promise<string[]> {
    if (
      !this.qdrantService.isAvailable() ||
      !this.embeddingsService.isAvailable()
    ) {
      return [];
    }
    const bid = businessId.toString();
    const q = (query ?? '').trim();
    if (!q) return [];
    const cacheKey = this.makeExampleCacheKey(bid, q, limit);
    const cached = this.getCacheValue(this.exampleRepliesCache, cacheKey);
    if (cached) {
      return [...cached];
    }

    const vector = await this.embeddingsService.embed(q);
    if (!vector) return [];
    const results = await this.qdrantService.search(
      bid,
      vector,
      limit,
      MIN_SCORE_THRESHOLD,
      [STYLE_VECTOR_FILTER],
    );
    const replies: string[] = [];
    for (const r of results) {
      const p = r.payload;
      const preferred = p?.preferredResponse ?? p?.content;
      if (typeof preferred === 'string' && preferred.trim()) {
        replies.push(preferred.trim());
      }
    }
    if (replies.length > 0) {
      this.setCacheValue(
        this.exampleRepliesCache,
        cacheKey,
        replies,
        EXAMPLE_CACHE_TTL_MS,
      );
    }
    return replies;
  }

  /**
   * Attempts to find a high-confidence preferred-response override for the current turn.
   * Uses user message + draft response as retrieval query so owner corrections can be reused
   * without changing frontend contracts.
   */
  async getPreferredOverrideForTurn(
    businessId: Types.ObjectId,
    userMessage: string,
    draftResponse: string,
    minScoreThreshold: number = PREFERRED_OVERRIDE_SCORE_THRESHOLD,
  ): Promise<{ response: string; score: number } | undefined> {
    if (
      !this.qdrantService.isAvailable() ||
      !this.embeddingsService.isAvailable()
    ) {
      return undefined;
    }

    const bid = businessId.toString();
    const query = [userMessage, draftResponse]
      .map((v) => (v ?? '').trim())
      .filter(Boolean)
      .join(' ');
    if (!query) return undefined;

    const cacheKey = `${bid}|ovr|${this.normalizeForCacheKey(query)}`;
    const cachedEntry = this.preferredOverrideCache.get(cacheKey);
    if (cachedEntry) {
      if (cachedEntry.expiresAt > Date.now()) {
        return cachedEntry.value ?? undefined;
      }
      this.preferredOverrideCache.delete(cacheKey);
    }

    const vector = await this.embeddingsService.embed(query);
    if (!vector) return undefined;

    const results = await this.qdrantService.search(
      bid,
      vector,
      8,
      minScoreThreshold,
      [PREFERRED_VECTOR_FILTER],
    );

    let best: { response: string; score: number } | null = null;
    for (const r of results) {
      const payload = r.payload ?? {};
      const type = String(payload.type ?? '');
      if (type !== 'preferred') continue;

      const preferred = payload.preferredResponse ?? payload.content;
      const responseText =
        typeof preferred === 'string' ? preferred.trim() : '';
      if (!responseText) continue;

      best = {
        response: responseText,
        score: r.score ?? 0,
      };
      break;
    }

    this.setCacheValue(
      this.preferredOverrideCache,
      cacheKey,
      best,
      PREFERRED_OVERRIDE_CACHE_TTL_MS,
    );

    return best ?? undefined;
  }

  private makeExampleCacheKey(
    businessId: string,
    query: string,
    limit: number,
  ): string {
    return `${businessId}|${limit}|${this.normalizeForCacheKey(query)}`;
  }

  private normalizeForCacheKey(value: string): string {
    return value.toLowerCase().replace(/\s+/g, ' ').trim();
  }

  private getCacheValue<T>(
    cache: Map<string, CacheEntry<T>>,
    key: string,
  ): T | null {
    const hit = cache.get(key);
    if (!hit) return null;
    if (hit.expiresAt <= Date.now()) {
      cache.delete(key);
      return null;
    }
    return hit.value;
  }

  private setCacheValue<T>(
    cache: Map<string, CacheEntry<T>>,
    key: string,
    value: T,
    ttlMs: number,
  ): void {
    cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  private invalidateBusinessCaches(businessId: string): void {
    const prefix = `${businessId}|`;
    for (const key of this.exampleRepliesCache.keys()) {
      if (!key.startsWith(prefix)) continue;
      this.exampleRepliesCache.delete(key);
    }
    for (const key of this.preferredOverrideCache.keys()) {
      if (!key.startsWith(prefix)) continue;
      this.preferredOverrideCache.delete(key);
    }
  }

  cleanupCaches(): void {
    const now = Date.now();
    for (const [key, entry] of this.exampleRepliesCache.entries()) {
      if (entry.expiresAt > now) continue;
      this.exampleRepliesCache.delete(key);
    }
    for (const [key, entry] of this.preferredOverrideCache.entries()) {
      if (entry.expiresAt > now) continue;
      this.preferredOverrideCache.delete(key);
    }
  }
}
