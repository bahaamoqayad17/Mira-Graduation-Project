import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { buildAdminPagination } from '../admin/common/utils';
import { Waitlist, WaitlistDocument } from '../bookings/schemas/waitlist.schema';
import { Business, BusinessDocument } from '../businesses/schemas/business.schema';
import { MemberDocument } from '../users/schemas/member.schema';
import { ProviderWaitlistQueryDto } from './dto/provider-waitlist-query.dto';
import {
  getBusinessLocalDateString,
  getDayRangeForLocalDate,
} from './provider-timezone.utils';

@Injectable()
export class ProviderWaitlistService {
  constructor(
    @InjectModel(Waitlist.name)
    private readonly waitlistModel: Model<WaitlistDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
  ) {}

  async getSummary(
    businessId: Types.ObjectId,
    member: MemberDocument,
  ): Promise<{
    stats: {
      assignedWaiting: number;
      eligibleUnassigned: number;
      todayQueue: number;
      expectedRevenue: number;
    };
  }> {
    const business = await this.businessModel
      .findById(businessId)
      .select('timezone')
      .lean()
      .exec();
    const timezone = business?.timezone ?? 'UTC';
    const today = getBusinessLocalDateString(new Date(), timezone);
    const todayRange = getDayRangeForLocalDate(today, timezone);

    const [assignedWaiting, eligibleUnassigned, todayStats] = await Promise.all([
      this.waitlistModel.countDocuments({
        business: businessId,
        provider: member._id,
        status: 'waiting',
      }),
      this.waitlistModel.countDocuments(
        this.buildEligibleUnassignedMatch(businessId, member, 'waiting'),
      ),
      this.waitlistModel.aggregate<{ expectedRevenue: number; todayQueue: number }>([
        {
          $match: {
            business: businessId,
            status: 'waiting',
            $or: [
              { provider: member._id },
              this.buildEligibleUnassignedOrClause(member),
            ],
          } as any,
        },
        {
          $lookup: {
            from: 'services',
            localField: 'service',
            foreignField: '_id',
            as: 'serviceDoc',
          },
        },
        {
          $addFields: {
            serviceDoc: { $arrayElemAt: ['$serviceDoc', 0] },
            isTodayQueue: {
              $cond: [
                {
                  $and: [
                    { $gte: ['$preferredDate', todayRange.start] },
                    { $lt: ['$preferredDate', todayRange.end] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            expectedRevenue: { $sum: { $ifNull: ['$serviceDoc.price', 0] } },
            todayQueue: { $sum: '$isTodayQueue' },
          },
        },
      ]),
    ]);

    return {
      stats: {
        assignedWaiting,
        eligibleUnassigned,
        todayQueue: Number(todayStats[0]?.todayQueue ?? 0),
        expectedRevenue: Number(todayStats[0]?.expectedRevenue ?? 0),
      },
    };
  }

  async getList(
    businessId: Types.ObjectId,
    member: MemberDocument,
    query: ProviderWaitlistQueryDto,
  ): Promise<{
    data: Array<{
      id: string;
      customer: {
        id: string;
        name: string;
        mobile_number: string | null;
        email: string | null;
      };
      service: {
        id: string;
        name: string;
        price: number;
        durationMins: number;
      };
      provider: {
        id: string | null;
        name: string | null;
      };
      assignmentScope: 'assigned' | 'eligible_unassigned';
      preferredDate: string | null;
      preferredTimeRanges: string[];
      note: string | null;
      order: number;
      status: string;
      createdAt: string | null;
    }>;
    pagination: ReturnType<typeof buildAdminPagination>;
  }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const business = await this.businessModel
      .findById(businessId)
      .select('timezone')
      .lean()
      .exec();
    const timezone = business?.timezone ?? 'UTC';

    const pipeline: PipelineStage[] = [
      {
        $match: this.buildRelevantMatch(businessId, member, query, timezone),
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer',
          foreignField: '_id',
          as: 'customerDoc',
        },
      },
      {
        $lookup: {
          from: 'services',
          localField: 'service',
          foreignField: '_id',
          as: 'serviceDoc',
        },
      },
      {
        $lookup: {
          from: 'members',
          localField: 'provider',
          foreignField: '_id',
          as: 'providerDoc',
        },
      },
      {
        $addFields: {
          customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
          serviceDoc: { $arrayElemAt: ['$serviceDoc', 0] },
          providerDoc: { $arrayElemAt: ['$providerDoc', 0] },
          assignmentScope: {
            $cond: [{ $eq: ['$provider', member._id] }, 'assigned', 'eligible_unassigned'],
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'providerDoc.user',
          foreignField: '_id',
          as: 'providerUserDoc',
        },
      },
      {
        $addFields: {
          providerUserDoc: { $arrayElemAt: ['$providerUserDoc', 0] },
        },
      },
    ];

    const countResult = await this.waitlistModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.waitlistModel
      .aggregate([
        ...pipeline,
        { $sort: { preferredDate: 1, order: 1, createdAt: 1, _id: 1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: rows.map((row: any) => ({
        id: String(row._id),
        customer: {
          id: row.customerDoc?._id ? String(row.customerDoc._id) : '',
          name: row.customerDoc?.name ?? 'Customer',
          mobile_number: row.customerDoc?.mobile_number ?? null,
          email: row.customerDoc?.email ?? null,
        },
        service: {
          id: row.serviceDoc?._id ? String(row.serviceDoc._id) : '',
          name: row.serviceDoc?.name ?? 'Service',
          price: Number(row.serviceDoc?.price ?? 0),
          durationMins: Number(row.serviceDoc?.durationMins ?? 0),
        },
        provider: {
          id: row.providerDoc?._id ? String(row.providerDoc._id) : null,
          name:
            row.providerDoc?.providerDisplayName ??
            row.providerUserDoc?.name ??
            null,
        },
        assignmentScope: row.assignmentScope,
        preferredDate: row.preferredDate
          ? new Date(row.preferredDate).toISOString()
          : null,
        preferredTimeRanges: Array.isArray(row.preferredTimeRanges)
          ? row.preferredTimeRanges
          : [],
        note: row.note ?? null,
        order: Number(row.order ?? 0),
        status: row.status,
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  private buildRelevantMatch(
    businessId: Types.ObjectId,
    member: MemberDocument,
    query: ProviderWaitlistQueryDto,
    timezone: string,
  ): Record<string, unknown> {
    const base: Record<string, unknown> = {
      business: businessId,
    };

    if (query.status) {
      base.status = query.status;
    }

    if (query.date) {
      const range = getDayRangeForLocalDate(query.date, timezone);
      base.preferredDate = { $gte: range.start, $lt: range.end };
    }

    if (query.scope === 'assigned') {
      return { ...base, provider: member._id };
    }

    if (query.scope === 'eligible_unassigned') {
      return this.buildEligibleUnassignedMatch(
        businessId,
        member,
        query.status,
        query.date,
        timezone,
      );
    }

    return {
      ...base,
      $or: [{ provider: member._id }, this.buildEligibleUnassignedOrClause(member)],
    };
  }

  private buildEligibleUnassignedMatch(
    businessId: Types.ObjectId,
    member: MemberDocument,
    status?: string,
    date?: string,
    timezone: string = 'UTC',
  ): Record<string, unknown> {
    const match: Record<string, unknown> = {
      business: businessId,
      ...this.buildEligibleUnassignedOrClause(member),
    };

    if (status) {
      match.status = status;
    }

    if (date) {
      const range = getDayRangeForLocalDate(date, timezone);
      match.preferredDate = { $gte: range.start, $lt: range.end };
    }

    return match;
  }

  private buildEligibleUnassignedOrClause(
    member: MemberDocument,
  ): Record<string, unknown> {
    const clause: Record<string, unknown> = {
      $or: [{ provider: null }, { provider: { $exists: false } }],
    };

    if ((member.serviceIds ?? []).length > 0) {
      clause.service = { $in: member.serviceIds };
    }

    return clause;
  }
}
