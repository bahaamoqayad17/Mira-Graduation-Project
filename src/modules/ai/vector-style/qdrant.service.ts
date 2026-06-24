import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QdrantClient } from '@qdrant/js-client-rest';

const DEFAULT_COLLECTION_NAME = 'business_style';
const DEFAULT_EMBEDDING_DIMENSION = 1536;
const DEFAULT_DISTANCE = 'Cosine';
const DEFAULT_QDRANT_TIMEOUT_MS = 30000;
const DEFAULT_QDRANT_MAX_CONNECTIONS = 1;

type QdrantPayloadMatch =
  | { value: string | number | boolean }
  | { any: Array<string | number | boolean> };

export type QdrantPayloadCondition = {
  key: string;
  match: QdrantPayloadMatch;
};

type QdrantClientOptions = {
  url?: string;
  host?: string;
  port?: number;
  https?: boolean;
  prefix?: string;
  apiKey?: string;
  headers?: Record<string, string>;
  timeout: number;
  maxConnections: number;
  checkCompatibility: boolean;
};

function buildQdrantClientTarget(
  rawUrl: string,
): Pick<QdrantClientOptions, 'url' | 'host' | 'port' | 'https' | 'prefix'> {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { url: trimmed };

  try {
    const parsed = new URL(trimmed);
    return {
      host: parsed.hostname,
      port: parsed.port
        ? Number(parsed.port)
        : parsed.protocol === 'https:'
          ? 443
          : 80,
      https: parsed.protocol === 'https:',
      prefix:
        parsed.pathname && parsed.pathname !== '/'
          ? parsed.pathname
          : undefined,
    };
  } catch {
    return { url: trimmed };
  }
}

@Injectable()
export class QdrantService implements OnModuleInit {
  private readonly logger = new Logger(QdrantService.name);
  private static readonly SEARCH_MAX_ATTEMPTS = 2;
  private client: QdrantClient | null = null;
  private clientOptions: QdrantClientOptions | null = null;
  private enabled = false;
  private url = '';
  private authErrorLogged = false;
  private collectionEnsured = false;
  private collectionName = DEFAULT_COLLECTION_NAME;
  private embeddingDimension = DEFAULT_EMBEDDING_DIMENSION;
  private distance: 'Cosine' | 'Euclid' | 'Dot' = DEFAULT_DISTANCE;
  private timeoutMs = DEFAULT_QDRANT_TIMEOUT_MS;
  private maxConnections = DEFAULT_QDRANT_MAX_CONNECTIONS;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    this.enabled =
      this.configService.get<boolean>('integrations.qdrant.enabled') ?? false;
    const name = this.configService.get<string>(
      'integrations.qdrant.collectionName',
    );
    if (name?.trim()) this.collectionName = name.trim();

    const dimRaw = this.configService.get<string>(
      'integrations.qdrant.embeddingDimension',
    );
    if (dimRaw != null) {
      const dim = parseInt(String(dimRaw), 10);
      if (!Number.isNaN(dim) && dim > 0) this.embeddingDimension = dim;
    }

    const dist = this.configService.get<string>('integrations.qdrant.distance');
    if (dist === 'Euclid' || dist === 'Dot') this.distance = dist;
    else if (dist?.trim()) this.distance = 'Cosine';

    const timeoutRaw =
      process.env.QDRANT_TIMEOUT_MS ??
      this.configService.get<string>('integrations.qdrant.timeoutMs');
    if (timeoutRaw != null) {
      const timeout = parseInt(String(timeoutRaw), 10);
      if (!Number.isNaN(timeout) && timeout > 0) {
        this.timeoutMs = timeout;
      }
    }

    const maxConnectionsRaw =
      process.env.QDRANT_MAX_CONNECTIONS ??
      this.configService.get<string>('integrations.qdrant.maxConnections');
    if (maxConnectionsRaw != null) {
      const parsed = parseInt(String(maxConnectionsRaw), 10);
      if (!Number.isNaN(parsed) && parsed > 0) {
        this.maxConnections = parsed;
      }
    }

    const url = (
      this.configService.get<string>('integrations.qdrant.url') ?? ''
    ).trim();
    this.url = url;
    const apiKey = this.configService.get<string>('integrations.qdrant.apiKey');
    const authModeRaw = this.configService.get<string>(
      'integrations.qdrant.authMode',
    );
    const authMode = (authModeRaw ?? 'api_key').toLowerCase().trim();

    if (!this.enabled || !url) {
      this.logger.log('Qdrant is disabled or QDRANT_URL not set');
      return;
    }

    try {
      const options: QdrantClientOptions = {
        ...buildQdrantClientTarget(url),
        timeout: this.timeoutMs,
        maxConnections: this.maxConnections,
        checkCompatibility: false,
      };
      const sanitizedKey = apiKey?.trim();
      if (sanitizedKey) {
        if (authMode === 'bearer') {
          options.headers = { Authorization: `Bearer ${sanitizedKey}` };
        } else {
          options.apiKey = sanitizedKey;
        }
      }
      this.logger.log(
        `Qdrant init url=${url} collection=${this.collectionName} authMode=${authMode} apiKey=${sanitizedKey ? 'set' : '<empty>'}`,
      );

      this.clientOptions = options;
      this.client = new QdrantClient(options);
      this.logger.log(
        'Qdrant client initialized (single collection multi-tenant)',
      );
      void this.client
        .collectionExists(this.collectionName)
        .catch((err) =>
          this.handleQdrantAuthError('init.collectionExists', err),
        );
    } catch (err) {
      this.logger.warn('Qdrant client init failed', err);
    }
  }

  isAvailable(): boolean {
    return !!this.client && this.enabled;
  }

  /**
   * Ensure the shared style collection exists (once). Creates it with Cosine distance,
   * embedding dimension, and a payload index on businessId for fast tenant filtering.
   */
  private async ensureCollection(): Promise<void> {
    if (!this.client || this.collectionEnsured) return;
    try {
      const exists = await this.client.collectionExists(this.collectionName);
      if (exists) {
        await this.ensurePayloadIndex('businessId');
        await this.ensurePayloadIndex('type');
        await this.ensurePayloadIndex('knowledgeItemId');
        this.collectionEnsured = true;
        return;
      }
      await this.client.createCollection(this.collectionName, {
        vectors: {
          size: this.embeddingDimension,
          distance: this.distance,
        },
      });
      try {
        await this.client.createPayloadIndex(this.collectionName, {
          field_name: 'businessId',
          field_schema: 'keyword',
        });
      } catch (indexErr) {
        this.logger.log(
          `Payload index businessId may already exist: ${(indexErr as Error).message}`,
        );
      }
      await this.ensurePayloadIndex('type');
      await this.ensurePayloadIndex('knowledgeItemId');
      this.collectionEnsured = true;
      this.logger.log(
        `Created Qdrant collection: ${this.collectionName} (multi-tenant)`,
      );
    } catch (err) {
      this.handleQdrantAuthError(
        `ensureCollection.${this.collectionName}`,
        err,
      );
      this.logger.warn(`ensureCollection ${this.collectionName} failed`, err);
      throw err;
    }
  }

  /**
   * Upsert points into the shared collection. Payload must include businessId for tenant isolation.
   * On 404 we retry once after re-ensuring the collection.
   */
  async upsert(
    businessId: string,
    points: Array<{
      id: string;
      vector: number[];
      payload: Record<string, unknown>;
    }>,
  ): Promise<void> {
    if (!this.client || !points.length) return;
    const upsertPayload = {
      wait: true as const,
      points: points.map((p) => ({
        id: p.id,
        vector: p.vector,
        payload: p.payload,
      })),
    };
    await this.ensureCollection();
    try {
      await this.client.upsert(this.collectionName, upsertPayload);
    } catch (err) {
      const isNotFound =
        (err as { message?: string; status?: number })?.message?.includes?.(
          'Not Found',
        ) || (err as { status?: number })?.status === 404;
      if (isNotFound) {
        this.collectionEnsured = false;
        this.logger.warn(
          `Qdrant upsert ${this.collectionName} returned Not Found, re-ensuring collection and retrying`,
        );
        await this.ensureCollection();
        const client = this.client;
        if (client) await client.upsert(this.collectionName, upsertPayload);
        return;
      }
      this.logger.warn(`Qdrant upsert ${this.collectionName} failed`, err);
      throw err;
    }
  }

  /**
   * Scroll all points for a business (multi-tenant). Returns id and payload only.
   */
  async scrollByBusinessId(
    businessId: string,
    limit = 500,
    filters: QdrantPayloadCondition[] = [],
  ): Promise<Array<{ id: string; payload: Record<string, unknown> }>> {
    if (!this.client) return [];
    const name = this.collectionName;
    const results: Array<{ id: string; payload: Record<string, unknown> }> = [];
    let offset: string | number | undefined;
    try {
      const exists = await this.client.collectionExists(name);
      if (!exists) return [];
      do {
        const scrollResult = await this.client.scroll(name, {
          filter: this.buildTenantFilter(businessId, filters),
          limit,
          offset,
          with_payload: true,
          with_vector: false,
        });
        const points = scrollResult?.points ?? [];
        for (const p of points) {
          const id = p.id;
          results.push({
            id: typeof id === 'string' ? id : String(id),
            payload: (p.payload as Record<string, unknown>) ?? {},
          });
        }
        const next = scrollResult?.next_page_offset;
        offset = next != null && typeof next !== 'object' ? next : undefined;
      } while (offset !== undefined);
    } catch (err) {
      this.handleQdrantAuthError(`scroll.${name}`, err);
      this.logger.warn(`Qdrant scroll ${name} failed`, err);
    }
    return results;
  }

  /**
   * Retrieve one point by id. Returns payload only if the point exists and belongs to the business (tenant check).
   */
  async getPointById(
    businessId: string,
    pointId: string,
    filters: QdrantPayloadCondition[] = [],
  ): Promise<{ id: string; payload: Record<string, unknown> } | null> {
    if (!this.client) return null;
    try {
      const exists = await this.client.collectionExists(this.collectionName);
      if (!exists) return null;
      const result = await this.client.retrieve(this.collectionName, {
        ids: [pointId],
        with_payload: true,
        with_vector: false,
      });
      const points = result ?? [];
      const point = Array.isArray(points) ? points[0] : null;
      if (!point) return null;
      const payload = (point.payload as Record<string, unknown>) ?? {};
      if (payload.businessId !== businessId) return null;
      if (!this.payloadMatchesFilters(payload, filters)) return null;
      const id = point.id;
      return {
        id: typeof id === 'string' ? id : String(id),
        payload,
      };
    } catch (err) {
      this.handleQdrantAuthError(`getPointById.${pointId}`, err);
      this.logger.log(`Qdrant getPointById ${pointId} failed`, err);
      return null;
    }
  }

  /**
   * Delete one point by id. Only deletes if the point belongs to the business (tenant check).
   * Returns true if deleted, false if not found or not owned.
   */
  async deletePoint(
    businessId: string,
    pointId: string,
    filters: QdrantPayloadCondition[] = [],
  ): Promise<boolean> {
    const point = await this.getPointById(businessId, pointId, filters);
    if (!point) return false;
    if (!this.client) return false;
    try {
      await this.client.delete(this.collectionName, {
        wait: true,
        points: [pointId],
      });
      this.logger.log(`Deleted point ${pointId} for business ${businessId}`);
      return true;
    } catch (err) {
      this.logger.warn(
        `Qdrant delete ${this.collectionName} point ${pointId} failed`,
        err,
      );
      throw err;
    }
  }

  /**
   * Search for similar vectors in the shared collection, scoped to the given business (multi-tenant).
   */
  async search(
    businessId: string,
    vector: number[],
    limit: number,
    scoreThreshold?: number,
    filters: QdrantPayloadCondition[] = [],
  ): Promise<Array<{ payload: Record<string, unknown>; score: number }>> {
    if (!this.client) return [];
    for (
      let attempt = 1;
      attempt <= QdrantService.SEARCH_MAX_ATTEMPTS;
      attempt += 1
    ) {
      try {
        const result = await this.client.search(this.collectionName, {
          vector,
          limit,
          with_payload: true,
          score_threshold: scoreThreshold,
          filter: this.buildTenantFilter(businessId, filters),
          // timeout: Math.ceil(this.timeoutMs / 1000),
        });

        return (result ?? []).map((r) => ({
          payload: (r.payload as Record<string, unknown>) ?? {},
          score: r.score ?? 0,
        }));
      } catch (err) {
        const isNotFound =
          (err as { message?: string; status?: number })?.message?.includes?.(
            'Not Found',
          ) || (err as { status?: number })?.status === 404;
        if (isNotFound) {
          return [];
        }

        this.handleQdrantAuthError(`search.${this.collectionName}`, err);
        const shouldRetry =
          attempt < QdrantService.SEARCH_MAX_ATTEMPTS &&
          this.isTransientSearchError(err);
        const suffix = shouldRetry
          ? ` (attempt ${attempt}/${QdrantService.SEARCH_MAX_ATTEMPTS}, retrying)`
          : '';
        this.logger.warn(
          `Qdrant search ${this.collectionName} failed${suffix}`,
          err,
        );

        if (!shouldRetry) {
          return [];
        }
        this.recreateClient();
      }
    }
    return [];
  }

  private handleQdrantAuthError(scope: string, err: unknown): void {
    const status = (err as { status?: number })?.status;
    if (status !== 401 || this.authErrorLogged) return;
    this.authErrorLogged = true;
    this.logger.error(
      `Qdrant auth failed at ${scope}. url=${this.url} collection=${this.collectionName}. Verify QDRANT_API_KEY and SSH tunnel target.`,
    );
  }

  async deleteByFilter(
    businessId: string,
    filters: QdrantPayloadCondition[],
  ): Promise<void> {
    if (!this.client) return;
    await this.ensureCollection();
    try {
      await this.client.delete(this.collectionName, {
        wait: true,
        filter: this.buildTenantFilter(businessId, filters),
      });
    } catch (err) {
      this.logger.warn(
        `Qdrant deleteByFilter ${this.collectionName} failed`,
        err,
      );
      throw err;
    }
  }

  private async ensurePayloadIndex(fieldName: string): Promise<void> {
    if (!this.client) return;
    try {
      await this.client.createPayloadIndex(this.collectionName, {
        field_name: fieldName,
        field_schema: 'keyword',
      });
    } catch (indexErr) {
      this.logger.log(
        `Payload index ${fieldName} may already exist: ${(indexErr as Error).message}`,
      );
    }
  }

  private buildTenantFilter(
    businessId: string,
    filters: QdrantPayloadCondition[] = [],
  ) {
    return {
      must: [{ key: 'businessId', match: { value: businessId } }, ...filters],
    };
  }

  private payloadMatchesFilters(
    payload: Record<string, unknown>,
    filters: QdrantPayloadCondition[],
  ): boolean {
    return filters.every((filter) => {
      const actual = payload[filter.key];
      if ('value' in filter.match) {
        return actual === filter.match.value;
      }
      return filter.match.any.includes(actual as string | number | boolean);
    });
  }

  private isTransientSearchError(err: unknown): boolean {
    const status = (err as { status?: number })?.status;
    if (status === 408 || status === 429 || status === 502 || status === 503) {
      return true;
    }

    const message = String((err as { message?: string })?.message ?? '');
    if (
      /\b(fetch failed|timeout|timed out|socket|other side closed|econnreset|connect reset)\b/i.test(
        message,
      )
    ) {
      return true;
    }

    const cause = (err as { cause?: { code?: string; message?: string } })
      ?.cause;
    const causeCode = String(cause?.code ?? '');
    if (
      [
        'UND_ERR_SOCKET',
        'UND_ERR_CONNECT_TIMEOUT',
        'ECONNRESET',
        'ETIMEDOUT',
      ].includes(causeCode)
    ) {
      return true;
    }

    return /\b(socket|closed|timeout|timed out)\b/i.test(
      String(cause?.message ?? ''),
    );
  }

  private recreateClient(): void {
    if (!this.clientOptions) return;
    try {
      this.client = new QdrantClient(this.clientOptions);
    } catch (error) {
      this.logger.log('Failed to recreate Qdrant client', error);
    }
  }
}
