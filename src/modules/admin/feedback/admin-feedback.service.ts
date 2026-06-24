import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { Business, BusinessDocument } from '../../businesses/schemas/business.schema';
import { Customer, CustomerDocument } from '../../customers/schemas/customer.schema';
import {
  CustomerFeedback,
  CustomerFeedbackDocument,
} from '../../feedback/schemas/customer-feedback.schema';
import {
  ProviderFeedback,
  ProviderFeedbackDocument,
} from '../../feedback/schemas/provider-feedback.schema';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminFeedbackCustomerQueryDto,
  AdminFeedbackCustomerResponseDto,
  AdminFeedbackDetailResponseDto,
  AdminFeedbackProviderQueryDto,
  AdminFeedbackProviderResponseDto,
  AdminFeedbackSummaryResponseDto,
} from './dto';

@Injectable()
export class AdminFeedbackService {
  constructor(
    @InjectModel(CustomerFeedback.name)
    private readonly customerFeedbackModel: Model<CustomerFeedbackDocument>,
    @InjectModel(ProviderFeedback.name)
    private readonly providerFeedbackModel: Model<ProviderFeedbackDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
  ) {}

  async getSummary(): Promise<AdminFeedbackSummaryResponseDto> {
    const [customerRows, providerRows] = await Promise.all([
      this.customerFeedbackModel
        .aggregate([
          {
            $group: {
              _id: null,
              count: { $sum: 1 },
              positiveCount: {
                $sum: {
                  $cond: [{ $eq: ['$bookingExperience', 'great'] }, 1, 0],
                },
              },
              completedFlowsTotal: {
                $sum: { $ifNull: ['$completedBookingFlows', 0] },
              },
              completedFlowsCount: {
                $sum: {
                  $cond: [
                    { $gt: [{ $ifNull: ['$completedBookingFlows', 0] }, 0] },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ])
        .exec(),
      this.providerFeedbackModel
        .aggregate([
          {
            $group: {
              _id: null,
              count: { $sum: 1 },
              positiveCount: {
                $sum: {
                  $cond: [{ $eq: ['$likelihoodOfUse', 'definitely_use'] }, 1, 0],
                },
              },
              completedFlowsTotal: {
                $sum: { $ifNull: ['$completedBookingFlows', 0] },
              },
              completedFlowsCount: {
                $sum: {
                  $cond: [
                    { $gt: [{ $ifNull: ['$completedBookingFlows', 0] }, 0] },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ])
        .exec(),
    ]);

    const customer = customerRows[0];
    const provider = providerRows[0];
    const customerCount = Number(customer?.count ?? 0);
    const providerCount = Number(provider?.count ?? 0);
    const totalFlows =
      Number(customer?.completedFlowsTotal ?? 0) +
      Number(provider?.completedFlowsTotal ?? 0);
    const totalFlowCount =
      Number(customer?.completedFlowsCount ?? 0) +
      Number(provider?.completedFlowsCount ?? 0);

    return {
      customerFeedbackCount: customerCount,
      providerFeedbackCount: providerCount,
      totalFeedbackCount: customerCount + providerCount,
      customerPositiveRate:
        customerCount > 0 ? Number(customer?.positiveCount ?? 0) / customerCount : 0,
      providerPositiveRate:
        providerCount > 0 ? Number(provider?.positiveCount ?? 0) / providerCount : 0,
      averageCompletedBookingFlows:
        totalFlowCount > 0 ? totalFlows / totalFlowCount : 0,
      generatedAt: new Date().toISOString(),
    };
  }

  async getCustomer(
    query: AdminFeedbackCustomerQueryDto,
  ): Promise<AdminFeedbackCustomerResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'createdAt';
    const match = this.buildCustomerMatch(query);

    const pipeline: PipelineStage[] = [
      { $match: match as any },
      {
        $lookup: {
          from: 'businesses',
          localField: 'business',
          foreignField: '_id',
          as: 'businessDoc',
        },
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
        $addFields: {
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
        },
      },
    ];

    if (query.search?.trim()) {
      const regex = new RegExp(this.escapeRegex(query.search.trim()), 'i');
      pipeline.push({
        $match: {
          $or: [
            { likedMost: regex },
            { confusingOrNeedsImprovement: regex },
            { source: regex },
            { 'businessDoc.name': regex },
            { 'customerDoc.name': regex },
            { firstName: regex },
            { lastName: regex },
          ],
        } as any,
      });
    }

    const countRows = await this.customerFeedbackModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await this.customerFeedbackModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        id: String(row._id),
        businessId: row.businessDoc?._id ? String(row.businessDoc._id) : null,
        businessName: row.businessDoc?.name ?? null,
        customerId: row.customerDoc?._id ? String(row.customerDoc._id) : null,
        customerName:
          row.customerDoc?.name ??
          ([row.firstName, row.lastName].filter(Boolean).join(' ') || null),
        source: row.source,
        bookingExperience: row.bookingExperience,
        understoodRequest: row.understoodRequest ?? null,
        wouldUseAgain: row.wouldUseAgain ?? null,
        likedMost: row.likedMost ?? null,
        attachmentCount: Array.isArray(row.attachments) ? row.attachments.length : 0,
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getProvider(
    query: AdminFeedbackProviderQueryDto,
  ): Promise<AdminFeedbackProviderResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'createdAt';
    const match = this.buildProviderMatch(query);

    const pipeline: PipelineStage[] = [
      { $match: match as any },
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
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
        },
      },
    ];

    if (query.search?.trim()) {
      const regex = new RegExp(this.escapeRegex(query.search.trim()), 'i');
      pipeline.push({
        $match: {
          $or: [
            { likedMost: regex },
            { confusingOrNeedsImprovement: regex },
            { source: regex },
            { shopName: regex },
            { firstName: regex },
            { lastName: regex },
            { 'businessDoc.name': regex },
          ],
        } as any,
      });
    }

    const countRows = await this.providerFeedbackModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await this.providerFeedbackModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        id: String(row._id),
        businessId: row.businessDoc?._id ? String(row.businessDoc._id) : null,
        businessName: row.businessDoc?.name ?? null,
        providerUserId: row.providerUser ? String(row.providerUser) : null,
        providerMemberId: row.providerMember ? String(row.providerMember) : null,
        source: row.source,
        likelihoodOfUse: row.likelihoodOfUse,
        savesTime: row.savesTime ?? null,
        bookingAccuracy: row.bookingAccuracy ?? null,
        wouldPay: row.wouldPay ?? null,
        likedMost: row.likedMost ?? null,
        attachmentCount: Array.isArray(row.attachments) ? row.attachments.length : 0,
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getDetail(
    feedbackId: string,
  ): Promise<AdminFeedbackDetailResponseDto> {
    if (!Types.ObjectId.isValid(feedbackId)) {
      throw new BadRequestException('Invalid feedbackId');
    }

    const [customerFeedback, providerFeedback] = await Promise.all([
      this.customerFeedbackModel.findById(feedbackId).lean().exec(),
      this.providerFeedbackModel.findById(feedbackId).lean().exec(),
    ]);

    if (!customerFeedback && !providerFeedback) {
      throw new NotFoundException('Feedback not found');
    }

    if (customerFeedback) {
      const [business, customer] = await Promise.all([
        customerFeedback.business
          ? this.businessModel
              .findById(customerFeedback.business)
              .select('name')
              .lean()
              .exec()
          : Promise.resolve(null),
        customerFeedback.customer
          ? this.customerModel
              .findById(customerFeedback.customer)
              .select('name')
              .lean()
              .exec()
          : Promise.resolve(null),
      ]);

      return {
        type: 'customer',
        id: String(customerFeedback._id),
        businessId: business?._id ? String(business._id) : this.toStringOrNull(customerFeedback.business),
        businessName: business?.name ?? null,
        payload: {
          customerId: customer?._id ? String(customer._id) : this.toStringOrNull(customerFeedback.customer),
          customerName: customer?.name ?? null,
          conversationId: this.toStringOrNull(customerFeedback.conversation),
          feedbackToken: customerFeedback.feedbackToken ?? null,
          firstName: customerFeedback.firstName ?? null,
          lastName: customerFeedback.lastName ?? null,
          phoneNumber: customerFeedback.phoneNumber ?? null,
          email: customerFeedback.email ?? null,
          source: customerFeedback.source,
          bookingExperience: customerFeedback.bookingExperience,
          understoodRequest: customerFeedback.understoodRequest ?? null,
          wouldUseAgain: customerFeedback.wouldUseAgain ?? null,
          likedMost: customerFeedback.likedMost ?? null,
          confusingOrNeedsImprovement:
            customerFeedback.confusingOrNeedsImprovement ?? null,
          completedBookingFlows: customerFeedback.completedBookingFlows ?? null,
        },
        attachments: this.mapAttachments(customerFeedback.attachments ?? []),
        createdAt: this.toIsoOrNull((customerFeedback as any).createdAt),
      };
    }

    const business = providerFeedback?.business
      ? await this.businessModel
          .findById(providerFeedback.business)
          .select('name')
          .lean()
          .exec()
      : null;

    return {
      type: 'provider',
      id: String(providerFeedback!._id),
      businessId: business?._id ? String(business._id) : this.toStringOrNull(providerFeedback!.business),
      businessName: business?.name ?? null,
      payload: {
        providerUserId: this.toStringOrNull(providerFeedback!.providerUser),
        providerMemberId: this.toStringOrNull(providerFeedback!.providerMember),
        feedbackToken: providerFeedback!.feedbackToken ?? null,
        firstName: providerFeedback!.firstName ?? null,
        lastName: providerFeedback!.lastName ?? null,
        shopName: providerFeedback!.shopName ?? null,
        instagram: providerFeedback!.instagram ?? null,
        city: providerFeedback!.city ?? null,
        phoneNumber: providerFeedback!.phoneNumber ?? null,
        email: providerFeedback!.email ?? null,
        source: providerFeedback!.source,
        likelihoodOfUse: providerFeedback!.likelihoodOfUse,
        savesTime: providerFeedback!.savesTime ?? null,
        miraClarity: providerFeedback!.miraClarity ?? null,
        bookingAccuracy: providerFeedback!.bookingAccuracy ?? null,
        wouldPay: providerFeedback!.wouldPay ?? null,
        likedMost: providerFeedback!.likedMost ?? null,
        confusingOrNeedsImprovement:
          providerFeedback!.confusingOrNeedsImprovement ?? null,
        oneThingForYes: providerFeedback!.oneThingForYes ?? null,
        completedBookingFlows: providerFeedback!.completedBookingFlows ?? null,
      },
      attachments: this.mapAttachments(providerFeedback!.attachments ?? []),
      createdAt: this.toIsoOrNull((providerFeedback as any).createdAt),
    };
  }

  private buildCustomerMatch(
    query: AdminFeedbackCustomerQueryDto,
  ): Record<string, unknown> {
    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.bookingExperience) {
      match.bookingExperience = query.bookingExperience;
    }
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });
    if (dateRange.from || dateRange.to) {
      match.createdAt = {};
      if (dateRange.from) {
        (match.createdAt as Record<string, unknown>).$gte = dateRange.from;
      }
      if (dateRange.to) {
        (match.createdAt as Record<string, unknown>).$lt = dateRange.to;
      }
    }
    return match;
  }

  private buildProviderMatch(
    query: AdminFeedbackProviderQueryDto,
  ): Record<string, unknown> {
    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.likelihoodOfUse) {
      match.likelihoodOfUse = query.likelihoodOfUse;
    }
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });
    if (dateRange.from || dateRange.to) {
      match.createdAt = {};
      if (dateRange.from) {
        (match.createdAt as Record<string, unknown>).$gte = dateRange.from;
      }
      if (dateRange.to) {
        (match.createdAt as Record<string, unknown>).$lt = dateRange.to;
      }
    }
    return match;
  }

  private mapAttachments(items: Array<Record<string, any>>) {
    return items.map((item) => ({
      fileName: item.fileName,
      mimeType: item.mimeType,
      sizeBytes: Number(item.sizeBytes ?? 0),
      url: item.url,
      storageKey: item.storageKey,
      uploadedByType: item.uploadedByType,
      uploadedAt: this.toIsoOrNull(item.uploadedAt),
    }));
  }

  private toObjectIdOrThrow(value: string, fieldName: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }
    return new Types.ObjectId(value);
  }

  private toStringOrNull(value: unknown): string | null {
    if (!value) {
      return null;
    }
    return String(value);
  }

  private toIsoOrNull(value?: Date | string | null): string | null {
    if (!value) {
      return null;
    }
    return new Date(value).toISOString();
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
