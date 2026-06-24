import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { Types } from 'mongoose';
import { EmbeddingsService } from './embeddings.service';
import { QdrantPayloadCondition, QdrantService } from './qdrant.service';
import type { KnowledgeBaseItemDocument } from '../schemas/knowledge-base-item.schema';

export type KnowledgeVectorItemType =
  | 'faq'
  | 'policy'
  | 'service_info'
  | 'custom';

export type RetrievedKnowledgeChunk = {
  id?: string;
  itemId: string;
  itemType: KnowledgeVectorItemType;
  title: string;
  content: string;
  tags?: string[];
  chunkIndex: number;
  chunkCount: number;
  score?: number;
};

type KnowledgeSourceItem = {
  _id: unknown;
  business: unknown;
  type: string;
  title: string;
  content: string;
  tags?: string[];
  isActive?: boolean;
  updatedAt?: Date | string;
  createdAt?: Date | string;
};

type KnowledgeChunk = {
  text: string;
  chunkIndex: number;
  chunkCount: number;
};

const KNOWLEDGE_VECTOR_TYPE = 'knowledge_chunk';
const KNOWLEDGE_VECTOR_SOURCE = 'knowledge_base';
const KNOWLEDGE_VECTOR_SCHEMA_VERSION = 'knowledge_vector_v1';
const DEFAULT_TOP_K = 5;
const DEFAULT_MIN_SCORE = 0.65;
const DEFAULT_CHUNK_SIZE = 1600;
const DEFAULT_CHUNK_OVERLAP = 200;
const DEFAULT_ALLOWED_ENV_MARKERS = ['staging', 'stg', 'lucien_stg'];

const KNOWLEDGE_VECTOR_FILTER: QdrantPayloadCondition = {
  key: 'type',
  match: { value: KNOWLEDGE_VECTOR_TYPE },
};
const ACTIVE_VECTOR_FILTER: QdrantPayloadCondition = {
  key: 'isActive',
  match: { value: true },
};

@Injectable()
export class KnowledgeVectorService {
  private readonly logger = new Logger(KnowledgeVectorService.name);

  constructor(
    private readonly qdrantService: QdrantService,
    private readonly embeddingsService: EmbeddingsService,
    private readonly configService: ConfigService,
  ) {}

  isRuntimeEnabled(): boolean {
    return (
      this.getBooleanConfig('KNOWLEDGE_VECTOR_ENABLED', true) &&
      this.isAllowedEnvironment()
    );
  }

  isWriteEnabled(): boolean {
    return (
      this.getBooleanConfig('KNOWLEDGE_VECTOR_DUAL_WRITE', true) &&
      this.isAllowedEnvironment()
    );
  }

  isAvailable(): boolean {
    return (
      this.qdrantService.isAvailable() && this.embeddingsService.isAvailable()
    );
  }

  async retrieveRelevantKnowledge(
    businessId: Types.ObjectId,
    message: string,
  ): Promise<RetrievedKnowledgeChunk[]> {
    if (!this.isRuntimeEnabled() || !this.isAvailable()) {
      return [];
    }

    const query = (message ?? '').trim();
    if (!query) return [];

    const vector = await this.embeddingsService.embed(query);
    if (!vector) return [];

    const results = await this.qdrantService.search(
      businessId.toString(),
      vector,
      this.getNumberConfig('KNOWLEDGE_VECTOR_TOP_K', DEFAULT_TOP_K),
      this.getNumberConfig('KNOWLEDGE_VECTOR_MIN_SCORE', DEFAULT_MIN_SCORE),
      [KNOWLEDGE_VECTOR_FILTER, ACTIVE_VECTOR_FILTER],
    );

    return results
      .map((result) =>
        this.mapPayloadToRetrievedChunk(result.payload, result.score),
      )
      .filter((chunk): chunk is RetrievedKnowledgeChunk => Boolean(chunk));
  }

  async upsertKnowledgeItem(
    businessId: Types.ObjectId,
    item: KnowledgeBaseItemDocument | KnowledgeSourceItem,
  ): Promise<void> {
    if (!this.isWriteEnabled() || !this.isAvailable()) {
      return;
    }

    const normalized = this.normalizeItem(businessId, item);
    await this.deleteKnowledgeItem(businessId, normalized.itemId);

    if (!normalized.isActive) {
      return;
    }

    const chunks = this.chunkText(normalized.content);
    if (!chunks.length) return;

    const embeddingInputs = chunks.map((chunk) =>
      this.buildEmbeddingText({
        type: normalized.type,
        title: normalized.title,
        tags: normalized.tags,
        chunkText: chunk.text,
      }),
    );
    const embeddings = await this.embeddingsService.embedMany(embeddingInputs);
    const now = new Date().toISOString();
    const contentHash = this.hashText(
      [
        normalized.type,
        normalized.title,
        normalized.tags.join(','),
        normalized.content,
      ].join('\n'),
    );

    const points: Array<{
      id: string;
      vector: number[];
      payload: Record<string, unknown>;
    }> = [];

    chunks.forEach((chunk, index) => {
      const vector = embeddings[index];
      if (!vector) return;
      const id = this.makeKnowledgePointId(
        normalized.businessId,
        normalized.itemId,
        chunk.chunkIndex,
      );
      points.push({
        id,
        vector,
        payload: {
          businessId: normalized.businessId,
          type: KNOWLEDGE_VECTOR_TYPE,
          source: KNOWLEDGE_VECTOR_SOURCE,
          schemaVersion: KNOWLEDGE_VECTOR_SCHEMA_VERSION,
          knowledgeItemId: normalized.itemId,
          itemType: normalized.type,
          title: normalized.title,
          content: chunk.text,
          tags: normalized.tags,
          chunkIndex: chunk.chunkIndex,
          chunkCount: chunk.chunkCount,
          isActive: normalized.isActive,
          contentHash,
          createdAt: this.toIsoString(normalized.createdAt) ?? now,
          updatedAt: this.toIsoString(normalized.updatedAt) ?? now,
        },
      });
    });

    if (!points.length) {
      this.logger.warn(
        `No embeddings generated for knowledge item ${normalized.itemId}`,
      );
      return;
    }

    await this.qdrantService.upsert(normalized.businessId, points);
  }

  async deleteKnowledgeItem(
    businessId: Types.ObjectId,
    itemId: string,
  ): Promise<void> {
    if (!this.isWriteEnabled() || !this.qdrantService.isAvailable()) {
      return;
    }

    await this.qdrantService.deleteByFilter(businessId.toString(), [
      KNOWLEDGE_VECTOR_FILTER,
      { key: 'knowledgeItemId', match: { value: itemId } },
    ]);
  }

  async syncKnowledgeItemSafely(
    businessId: Types.ObjectId,
    item: KnowledgeBaseItemDocument | KnowledgeSourceItem,
  ): Promise<void> {
    try {
      await this.upsertKnowledgeItem(businessId, item);
    } catch (err) {
      this.logger.warn(
        `Knowledge vector sync failed for business ${businessId.toString()}`,
        err,
      );
    }
  }

  async deleteKnowledgeItemSafely(
    businessId: Types.ObjectId,
    itemId: string,
  ): Promise<void> {
    try {
      await this.deleteKnowledgeItem(businessId, itemId);
    } catch (err) {
      this.logger.warn(
        `Knowledge vector delete failed for item ${itemId}`,
        err,
      );
    }
  }

  buildEmbeddingText(input: {
    type: string;
    title: string;
    tags?: string[];
    chunkText: string;
  }): string {
    const tags = input.tags?.length ? input.tags.join(', ') : 'none';
    return [
      `Knowledge type: ${input.type}`,
      `Title: ${input.title}`,
      `Tags: ${tags}`,
      `Content: ${input.chunkText}`,
    ].join('\n');
  }

  private normalizeItem(
    businessId: Types.ObjectId,
    item: KnowledgeBaseItemDocument | KnowledgeSourceItem,
  ) {
    return {
      itemId: this.toIdString(item._id),
      businessId: businessId.toString(),
      type: this.normalizeItemType(item.type),
      title: String(item.title ?? '').trim(),
      content: String(item.content ?? '').trim(),
      tags: (item.tags ?? []).map((tag) => String(tag).trim()).filter(Boolean),
      isActive: item.isActive !== false,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  private normalizeItemType(type: string): KnowledgeVectorItemType {
    if (
      type === 'faq' ||
      type === 'policy' ||
      type === 'service_info' ||
      type === 'custom'
    ) {
      return type;
    }
    return 'custom';
  }

  private chunkText(text: string): KnowledgeChunk[] {
    const normalized = text.replace(/\r\n/g, '\n').trim();
    if (!normalized) return [];

    const maxChars = this.getNumberConfig(
      'KNOWLEDGE_VECTOR_CHUNK_CHARS',
      DEFAULT_CHUNK_SIZE,
    );
    const overlap = Math.min(
      this.getNumberConfig(
        'KNOWLEDGE_VECTOR_CHUNK_OVERLAP',
        DEFAULT_CHUNK_OVERLAP,
      ),
      Math.max(0, maxChars - 1),
    );

    if (normalized.length <= maxChars) {
      return [{ text: normalized, chunkIndex: 0, chunkCount: 1 }];
    }

    const chunks: string[] = [];
    let start = 0;
    while (start < normalized.length) {
      const hardEnd = Math.min(start + maxChars, normalized.length);
      let end = hardEnd;
      if (hardEnd < normalized.length) {
        const boundary = Math.max(
          normalized.lastIndexOf('\n\n', hardEnd),
          normalized.lastIndexOf('. ', hardEnd),
          normalized.lastIndexOf(' ', hardEnd),
        );
        if (boundary > start + Math.floor(maxChars * 0.6)) {
          end = boundary + 1;
        }
      }
      chunks.push(normalized.slice(start, end).trim());
      if (end >= normalized.length) break;
      start = Math.max(0, end - overlap);
    }

    return chunks.map((chunk, index) => ({
      text: chunk,
      chunkIndex: index,
      chunkCount: chunks.length,
    }));
  }

  private mapPayloadToRetrievedChunk(
    payload: Record<string, unknown>,
    score?: number,
  ): RetrievedKnowledgeChunk | null {
    if (payload.type !== KNOWLEDGE_VECTOR_TYPE) return null;
    const itemId = String(payload.knowledgeItemId ?? '').trim();
    const title = String(payload.title ?? '').trim();
    const content = String(payload.content ?? '').trim();
    if (!itemId || !title || !content) return null;

    return {
      itemId,
      itemType: this.normalizeItemType(String(payload.itemType ?? 'custom')),
      title,
      content,
      tags: Array.isArray(payload.tags)
        ? payload.tags.map((tag) => String(tag))
        : undefined,
      chunkIndex: Number(payload.chunkIndex ?? 0),
      chunkCount: Number(payload.chunkCount ?? 1),
      score,
    };
  }

  private makeKnowledgePointId(
    businessId: string,
    itemId: string,
    chunkIndex: number,
  ): string {
    const hash = createHash('sha1')
      .update(
        `${KNOWLEDGE_VECTOR_SCHEMA_VERSION}:${businessId}:${itemId}:${chunkIndex}`,
      )
      .digest();
    const bytes = Buffer.from(hash.subarray(0, 16));
    bytes[6] = (bytes[6] & 0x0f) | 0x50;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = bytes.toString('hex');
    return [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20, 32),
    ].join('-');
  }

  private toIdString(value: unknown): string {
    if (value instanceof Types.ObjectId) {
      return value.toString();
    }
    if (
      value &&
      typeof value === 'object' &&
      'toString' in value &&
      typeof value.toString === 'function'
    ) {
      return value.toString();
    }
    return String(value ?? '');
  }

  private hashText(text: string): string {
    return createHash('sha256').update(text).digest('hex');
  }

  private toIsoString(value?: Date | string): string | undefined {
    if (!value) return undefined;
    if (value instanceof Date) return value.toISOString();
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
  }

  private isAllowedEnvironment(): boolean {
    const allowed = this.getAllowedEnvironmentMarkers();
    const current =
      this.configService.get<string>('APP_ENV')?.trim().toLowerCase() ||
      this.configService.get<string>('NODE_ENV')?.trim().toLowerCase() ||
      '';
    if (allowed.includes(current)) {
      return true;
    }

    return [
      this.configService.get<string>('DATABASE_URL'),
      this.configService.get<string>('integrations.qdrant.collectionName'),
      this.configService.get<string>('QDRANT_COLLECTION_NAME'),
    ].some((value) => this.containsAllowedMarker(value, allowed));
  }

  private getAllowedEnvironmentMarkers(): string[] {
    return (
      this.configService
        .get<string>('KNOWLEDGE_VECTOR_ALLOWED_ENVS')
        ?.split(',')
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean) ?? DEFAULT_ALLOWED_ENV_MARKERS
    );
  }

  private containsAllowedMarker(
    value: string | undefined,
    allowed: string[],
  ): boolean {
    const normalized = value?.trim().toLowerCase();
    if (!normalized) return false;
    return allowed.some((marker) => normalized.includes(marker));
  }

  private getBooleanConfig(key: string, fallback: boolean): boolean {
    const raw = this.configService.get<string | boolean>(key);
    if (typeof raw === 'boolean') return raw;
    if (typeof raw !== 'string') return fallback;
    const normalized = raw.trim().toLowerCase();
    if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
    if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
    return fallback;
  }

  private getNumberConfig(key: string, fallback: number): number {
    const raw = this.configService.get<string | number>(key);
    const parsed = typeof raw === 'number' ? raw : Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  }
}
