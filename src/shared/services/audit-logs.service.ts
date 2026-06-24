import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AuditActorType,
  AuditOutcome,
  AUDIT_ACTOR_TYPES,
} from '../constants/audit.constants';
import { RequestContextService } from '../context/request-context.service';
import { AuditLog, AuditLogDocument } from '../schemas/audit-log.schema';
import { AuditBackgroundQueueService } from './audit-background-queue.service';

const MAX_OBJECT_DEPTH = 6;
const MAX_STRING_LENGTH = 2000;
const SENSITIVE_KEYS = [
  'password',
  'token',
  'auth',
  'secret',
  'access_token',
  'refresh_token',
  'api_key',
  'card',
];

export interface CreateAuditLogInput {
  business?: Types.ObjectId | string;
  user?: Types.ObjectId | string;
  actorType?: AuditActorType;
  action: string;
  resource: string;
  resourceId: Types.ObjectId | string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  outcome?: AuditOutcome;
  source?: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuditLogsQuery {
  business: Types.ObjectId | string;
  limit?: number;
  before?: Date;
  action?: string;
  resource?: string;
  outcome?: string;
  actorType?: string;
  source?: string;
}

export interface AuditLogListItem {
  _id: Types.ObjectId;
  business?: Types.ObjectId;
  user?: Types.ObjectId;
  actorType: string;
  action: string;
  resource: string;
  resourceId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  outcome?: string;
  source?: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt?: Date;
}

type SanitizedRecord = Record<string, unknown>;

@Injectable()
export class AuditLogsService {
  private readonly logger = new Logger(AuditLogsService.name);

  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditLogModel: Model<AuditLogDocument>,
    private readonly queueService: AuditBackgroundQueueService,
    private readonly requestContextService: RequestContextService,
  ) {}

  log(input: CreateAuditLogInput): void {
    let normalized: Record<string, unknown>;

    try {
      normalized = this.normalize(input);
    } catch (error) {
      this.logger.warn(
        `Skipped audit log due to invalid payload: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
      return;
    }

    this.queueService.enqueue(async () => {
      await this.auditLogModel.create(normalized);
    });
  }

  async findByBusiness(query: AuditLogsQuery): Promise<{
    items: AuditLogListItem[];
    nextCursor?: string;
    hasMore: boolean;
  }> {
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 100);
    const filter: Record<string, unknown> = {
      business: this.toObjectId(query.business),
    };

    if (query.before) {
      filter['createdAt'] = { $lt: query.before };
    }
    if (query.action) {
      filter['action'] = query.action;
    }
    if (query.resource) {
      filter['resource'] = query.resource;
    }
    if (query.outcome) {
      filter['outcome'] = query.outcome;
    }
    if (query.actorType) {
      filter['actorType'] = query.actorType;
    }
    if (query.source) {
      filter['source'] = query.source;
    }

    const docs = await this.auditLogModel
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .lean<AuditLogListItem[]>()
      .exec();

    const hasMore = docs.length > limit;
    const page = hasMore ? docs.slice(0, limit) : docs;
    const cursorDate = hasMore ? page[page.length - 1]?.createdAt : undefined;
    const nextCursor = cursorDate
      ? new Date(cursorDate).toISOString()
      : undefined;

    return {
      items: page,
      hasMore,
      nextCursor,
    };
  }

  private normalize(input: CreateAuditLogInput): Record<string, unknown> {
    const context = this.requestContextService.get();
    const actorType = this.normalizeActorType(input.actorType);
    const business = input.business
      ? this.toObjectId(input.business)
      : undefined;
    const user = input.user ? this.toObjectId(input.user) : undefined;

    return {
      business,
      user,
      actorType,
      action: input.action,
      resource: input.resource,
      resourceId: String(input.resourceId),
      before: this.sanitizeObject(input.before),
      after: this.sanitizeObject(input.after),
      outcome: input.outcome ?? 'success',
      source: input.source,
      correlationId: input.correlationId || context?.requestId,
      metadata: this.sanitizeObject(input.metadata),
      ipAddress: input.ipAddress || context?.ipAddress,
      userAgent: input.userAgent || context?.userAgent,
    };
  }

  private sanitizeObject(
    value?: Record<string, unknown>,
  ): SanitizedRecord | undefined {
    if (!value) return undefined;
    return this.sanitizeValue(value, 0) as SanitizedRecord;
  }

  private sanitizeValue(value: unknown, depth: number): unknown {
    if (depth > MAX_OBJECT_DEPTH) return '[truncated]';

    if (value === null || value === undefined) return value;
    if (typeof value === 'number' || typeof value === 'boolean') return value;
    if (value instanceof Date) return value.toISOString();
    if (value instanceof Types.ObjectId) return value.toString();

    if (typeof value === 'string') {
      if (value.length > MAX_STRING_LENGTH) {
        return `${value.slice(0, MAX_STRING_LENGTH)}...[truncated]`;
      }
      return value;
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.sanitizeValue(item, depth + 1));
    }

    if (typeof value === 'object') {
      const output: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(
        value as Record<string, unknown>,
      )) {
        if (this.isSensitiveKey(key)) {
          output[key] = '[redacted]';
          continue;
        }
        output[key] = this.sanitizeValue(item, depth + 1);
      }
      return output;
    }

    if (typeof value === 'bigint') {
      return value.toString();
    }

    if (typeof value === 'function') {
      return `[function:${value.name || 'anonymous'}]`;
    }

    if (typeof value === 'symbol') {
      return value.description ? `[symbol:${value.description}]` : '[symbol]';
    }

    return '[unsupported]';
  }

  private isSensitiveKey(key: string): boolean {
    const normalized = key.toLowerCase();
    return SENSITIVE_KEYS.some((part) => normalized.includes(part));
  }

  private normalizeActorType(actorType?: string): AuditActorType {
    if (actorType && AUDIT_ACTOR_TYPES.includes(actorType as AuditActorType)) {
      return actorType as AuditActorType;
    }
    return 'system';
  }

  private toObjectId(value: Types.ObjectId | string): Types.ObjectId {
    if (value instanceof Types.ObjectId) {
      return value;
    }
    if (Types.ObjectId.isValid(value)) {
      return new Types.ObjectId(value);
    }
    throw new Error(`Invalid ObjectId: ${value}`);
  }
}
