import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import {
  AuditLog,
  AuditLogDocument,
} from '../../../shared/schemas/audit-log.schema';
import {
  Business,
  BusinessDocument,
} from '../../businesses/schemas/business.schema';
import { User, UserDocument } from '../../users/schemas/user.schema';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminAuditLogDetailResponseDto,
  AdminAuditLogsQueryDto,
  AdminAuditLogsResponseDto,
} from './dto';

type AuditAggregateRow = {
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
  businessDoc?: { _id: Types.ObjectId; name?: string };
  userDoc?: { _id: Types.ObjectId; name?: string; email?: string };
};

@Injectable()
export class AdminAuditLogsService {
  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditLogModel: Model<AuditLogDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async findAll(
    query: AdminAuditLogsQueryDto,
  ): Promise<AdminAuditLogsResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortField = query.sortBy ?? 'createdAt';
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const match = this.buildMatch(query);
    const pipeline = this.buildLookupPipeline(match, query.search?.trim());

    const countRows = await this.auditLogModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await this.auditLogModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: (rows as AuditAggregateRow[]).map((row) => this.mapListItem(row)),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async findOne(auditLogId: string): Promise<AdminAuditLogDetailResponseDto> {
    if (!Types.ObjectId.isValid(auditLogId)) {
      throw new BadRequestException('Invalid auditLogId');
    }

    const log = await this.auditLogModel.findById(auditLogId).lean().exec();
    if (!log) {
      throw new NotFoundException('Audit log not found');
    }

    const [business, user] = await Promise.all([
      log.business
        ? this.businessModel.findById(log.business).select('name').lean().exec()
        : Promise.resolve(null),
      log.user
        ? this.userModel.findById(log.user).select('name email').lean().exec()
        : Promise.resolve(null),
    ]);

    return {
      id: String(log._id),
      actor: {
        id: user?._id ? String(user._id) : log.user ? String(log.user) : null,
        actorType: log.actorType,
        name: user?.name ?? null,
        email: user?.email ?? null,
      },
      business: {
        id: business?._id
          ? String(business._id)
          : log.business
            ? String(log.business)
            : null,
        name: business?.name ?? null,
      },
      action: log.action,
      resource: log.resource,
      resourceId: log.resourceId,
      outcome: log.outcome ?? null,
      source: log.source ?? null,
      correlationId: log.correlationId ?? null,
      before: log.before ?? null,
      after: log.after ?? null,
      metadata: log.metadata ?? null,
      ipAddress: log.ipAddress ?? null,
      userAgent: log.userAgent ?? null,
      createdAt: this.toIso(log.createdAt),
    };
  }

  private buildMatch(query: AdminAuditLogsQueryDto): Record<string, unknown> {
    const match: Record<string, unknown> = {};
    const { from, to } = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    if (query.businessId) {
      match.business = new Types.ObjectId(query.businessId);
    }
    if (query.actorId) {
      match.user = new Types.ObjectId(query.actorId);
    }
    if (query.actorType) {
      match.actorType = query.actorType;
    }
    if (query.action) {
      match.action = query.action;
    }
    if (query.resource) {
      match.resource = query.resource;
    }
    if (query.outcome) {
      match.outcome = query.outcome;
    }
    if (query.source) {
      match.source = query.source;
    }
    if (from || to) {
      match.createdAt = {};
      if (from) {
        (match.createdAt as Record<string, unknown>).$gte = from;
      }
      if (to) {
        (match.createdAt as Record<string, unknown>).$lt = to;
      }
    }

    return match;
  }

  private buildLookupPipeline(
    match: Record<string, unknown>,
    search?: string,
  ): PipelineStage[] {
    const pipeline: PipelineStage[] = [
      { $match: match as any },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'userDoc',
        },
      },
      {
        $lookup: {
          from: 'businesses',
          localField: 'business',
          foreignField: '_id',
          as: 'businessDoc',
        },
      },
      {
        $addFields: {
          userDoc: { $arrayElemAt: ['$userDoc', 0] },
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
        },
      },
    ];

    if (search) {
      const regex = new RegExp(this.escapeRegex(search), 'i');
      pipeline.push({
        $match: {
          $or: [
            { action: regex },
            { resource: regex },
            { resourceId: regex },
            { outcome: regex },
            { source: regex },
            { correlationId: regex },
            { 'userDoc.name': regex },
            { 'userDoc.email': regex },
            { 'businessDoc.name': regex },
          ],
        } as any,
      });
    }

    return pipeline;
  }

  private mapListItem(row: AuditAggregateRow) {
    return {
      id: String(row._id),
      actor: {
        id: row.userDoc?._id
          ? String(row.userDoc._id)
          : row.user
            ? String(row.user)
            : null,
        actorType: row.actorType,
        name: row.userDoc?.name ?? null,
        email: row.userDoc?.email ?? null,
      },
      business: {
        id: row.businessDoc?._id
          ? String(row.businessDoc._id)
          : row.business
            ? String(row.business)
            : null,
        name: row.businessDoc?.name ?? null,
      },
      action: row.action,
      resource: row.resource,
      resourceId: row.resourceId,
      outcome: row.outcome ?? null,
      source: row.source ?? null,
      correlationId: row.correlationId ?? null,
      metadata: row.metadata ?? null,
      createdAt: this.toIso(row.createdAt),
    };
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private toIso(value?: Date | string | null): string {
    return value ? new Date(value).toISOString() : new Date(0).toISOString();
  }
}
