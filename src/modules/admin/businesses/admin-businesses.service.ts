import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { ContextService } from '../../ai/context/context.service';
import {
  Booking,
  BookingDocument,
} from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessDocument,
} from '../../businesses/schemas/business.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from '../../businesses/schemas/subscription.schema';
import {
  BusinessInvoice,
  BusinessInvoiceDocument,
} from '../../businesses/schemas/business-invoice.schema';
import {
  BusinessPaymentAttempt,
  BusinessPaymentAttemptDocument,
} from '../../businesses/schemas/business-payment-attempt.schema';
import {
  Conversation,
  ConversationDocument,
} from '../../conversations/schemas/conversation.schema';
import { Customer, CustomerDocument } from '../../customers/schemas/customer.schema';
import { Message, MessageDocument } from '../../messages/schemas/message.schema';
import { Payment, PaymentDocument } from '../../payments/schemas/payment.schema';
import {
  SupportTicket,
  SupportTicketDocument,
} from '../../support-tickets/schemas/support-ticket.schema';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import { User, UserDocument } from '../../users/schemas/user.schema';
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCES,
  AUDIT_SOURCES,
} from '../../../shared/constants/audit.constants';
import { AuditLogsService } from '../../../shared/services/audit-logs.service';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminBusinessDetailResponseDto,
  AdminBusinessesListResponseDto,
  AdminBusinessesQueryDto,
  AdminBusinessSummaryResponseDto,
  AdminBusinessUsageResponseDto,
} from './dto';

const ACTIVE_SUBSCRIPTION_MRR_STATUSES = [
  'paid',
  'active',
  'trialing',
  'unpaid',
  'past_due',
  'paused',
];

const DEFAULT_PROVIDER_SEAT_USD = 50;
const DEFAULT_CONFIRMED_BOOKING_USAGE_USD = 0.75;

@Injectable()
export class AdminBusinessesService {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
    @InjectModel(BusinessInvoice.name)
    private readonly businessInvoiceModel: Model<BusinessInvoiceDocument>,
    @InjectModel(BusinessPaymentAttempt.name)
    private readonly paymentAttemptModel: Model<BusinessPaymentAttemptDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(SupportTicket.name)
    private readonly supportTicketModel: Model<SupportTicketDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
    private readonly auditLogsService: AuditLogsService,
    private readonly contextService: ContextService,
  ) {}

  async findAll(
    query: AdminBusinessesQueryDto,
  ): Promise<AdminBusinessesListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'createdAt';
    const { start: monthStart, end: monthEnd } = this.getCurrentMonthRange();
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const match: Record<string, unknown> = {};
    if (query.status) {
      match.status = query.status;
    }
    if (query.miraStatus) {
      match.miraStatus = query.miraStatus;
    }
    if (dateRange.from || dateRange.to) {
      match.createdAt = {};
      if (dateRange.from) {
        (match.createdAt as Record<string, unknown>).$gte = dateRange.from;
      }
      if (dateRange.to) {
        (match.createdAt as Record<string, unknown>).$lt = dateRange.to;
      }
    }

    const search = query.search?.trim();
    const regex = search ? new RegExp(this.escapeRegex(search), 'i') : null;

    const pipeline: PipelineStage[] = [
      { $match: match as any },
      {
        $lookup: {
          from: 'users',
          localField: 'owner',
          foreignField: '_id',
          as: 'ownerDoc',
        },
      },
      {
        $lookup: {
          from: 'businesssubscriptions',
          localField: 'activeSubscription',
          foreignField: '_id',
          as: 'subscriptionDoc',
        },
      },
      {
        $lookup: {
          from: 'members',
          let: { businessId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$business', '$$businessId'] },
                status: 'active',
                isBookableProvider: true,
              },
            },
            {
              $group: {
                _id: null,
                count: { $sum: 1 },
              },
            },
          ],
          as: 'providerSeatStats',
        },
      },
      {
        $addFields: {
          providerSeatStats: { $arrayElemAt: ['$providerSeatStats', 0] },
        },
      },
      {
        $lookup: {
          from: 'bookings',
          let: { businessId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$business', '$$businessId'] },
                startAt: { $gte: monthStart, $lt: monthEnd },
              },
            },
            {
              $group: {
                _id: null,
                bookingsThisMonth: { $sum: 1 },
              },
            },
          ],
          as: 'bookingStats',
        },
      },
      {
        $lookup: {
          from: 'conversations',
          let: { businessId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$business', '$$businessId'] },
                updatedAt: { $gte: monthStart, $lt: monthEnd },
              },
            },
            {
              $group: {
                _id: null,
                conversationsThisMonth: { $sum: 1 },
                resolvedThisMonth: {
                  $sum: {
                    $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0],
                  },
                },
                lastConversationAt: { $max: '$lastMessageAt' },
              },
            },
          ],
          as: 'conversationStats',
        },
      },
      {
        $lookup: {
          from: 'messages',
          let: { businessId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$business', '$$businessId'] },
                createdAt: { $gte: monthStart, $lt: monthEnd },
              },
            },
            {
              $group: {
                _id: null,
                messagesThisMonth: { $sum: 1 },
                lastMessageAt: { $max: '$createdAt' },
              },
            },
          ],
          as: 'messageStats',
        },
      },
      {
        $lookup: {
          from: 'supporttickets',
          let: { businessId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$business', '$$businessId'] },
                status: { $in: ['open', 'reviewing'] },
              },
            },
            {
              $group: {
                _id: null,
                openSupportTickets: { $sum: 1 },
              },
            },
          ],
          as: 'supportStats',
        },
      },
      {
        $lookup: {
          from: 'bookings',
          let: { businessId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$business', '$$businessId'] } } },
            { $group: { _id: null, lastBookingAt: { $max: '$updatedAt' } } },
          ],
          as: 'latestBookingStats',
        },
      },
      {
        $lookup: {
          from: 'conversations',
          let: { businessId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$business', '$$businessId'] } } },
            {
              $group: {
                _id: null,
                lastConversationAt: { $max: '$lastMessageAt' },
              },
            },
          ],
          as: 'latestConversationStats',
        },
      },
      {
        $lookup: {
          from: 'messages',
          let: { businessId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$business', '$$businessId'] } } },
            {
              $group: {
                _id: null,
                lastMessageAt: { $max: '$createdAt' },
              },
            },
          ],
          as: 'latestMessageStats',
        },
      },
      {
        $addFields: {
          ownerDoc: { $arrayElemAt: ['$ownerDoc', 0] },
          subscriptionDoc: { $arrayElemAt: ['$subscriptionDoc', 0] },
          bookingStats: { $arrayElemAt: ['$bookingStats', 0] },
          conversationStats: { $arrayElemAt: ['$conversationStats', 0] },
          messageStats: { $arrayElemAt: ['$messageStats', 0] },
          supportStats: { $arrayElemAt: ['$supportStats', 0] },
          latestBookingStats: { $arrayElemAt: ['$latestBookingStats', 0] },
          latestConversationStats: {
            $arrayElemAt: ['$latestConversationStats', 0],
          },
          latestMessageStats: { $arrayElemAt: ['$latestMessageStats', 0] },
        },
      },
      {
        $addFields: {
          bookingsThisMonth: { $ifNull: ['$bookingStats.bookingsThisMonth', 0] },
          conversationsThisMonth: {
            $ifNull: ['$conversationStats.conversationsThisMonth', 0],
          },
          resolvedThisMonth: {
            $ifNull: ['$conversationStats.resolvedThisMonth', 0],
          },
          messagesThisMonth: { $ifNull: ['$messageStats.messagesThisMonth', 0] },
          openSupportTickets: {
            $ifNull: ['$supportStats.openSupportTickets', 0],
          },
          aiResolutionRateEstimate: {
            $cond: [
              { $gt: [{ $ifNull: ['$conversationStats.conversationsThisMonth', 0] }, 0] },
              {
                $divide: [
                  { $ifNull: ['$conversationStats.resolvedThisMonth', 0] },
                  { $ifNull: ['$conversationStats.conversationsThisMonth', 0] },
                ],
              },
              0,
            ],
          },
          lastActivityAt: {
            $max: [
              '$latestBookingStats.lastBookingAt',
              '$latestConversationStats.lastConversationAt',
              '$latestMessageStats.lastMessageAt',
            ],
          },
          subscriptionStatus: '$subscriptionDoc.status',
          billableProvidersCount: {
            $ifNull: ['$providerSeatStats.count', 0],
          },
          providerSeatAmountUsd: {
            $divide: [
              {
                $ifNull: [
                  '$subscriptionDoc.planSnapshot.providerSeatAmountCents',
                  { $ifNull: ['$subscriptionDoc.planSnapshot.baseAmountCents', 5000] },
                ],
              },
              100,
            ],
          },
          mrr: {
            $cond: [
              { $in: ['$subscriptionDoc.status', ACTIVE_SUBSCRIPTION_MRR_STATUSES] },
              {
                $multiply: [
                  {
                    $divide: [
                      {
                        $ifNull: [
                          '$subscriptionDoc.planSnapshot.providerSeatAmountCents',
                          { $ifNull: ['$subscriptionDoc.planSnapshot.baseAmountCents', 5000] },
                        ],
                      },
                      100,
                    ],
                  },
                  { $ifNull: ['$providerSeatStats.count', 0] },
                ],
              },
              0,
            ],
          },
        },
      },
    ];

    if (query.subscriptionStatus) {
      pipeline.push({
        $match: {
          subscriptionStatus: query.subscriptionStatus,
        } as any,
      });
    }

    if (regex) {
      pipeline.push({
        $match: {
          $or: [
            { name: regex },
            { email: regex },
            { mobile_number: regex },
            { business_type: regex },
            { 'ownerDoc.name': regex },
            { 'ownerDoc.email': regex },
          ],
        } as any,
      });
    }

    const countResult = await this.businessModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.businessModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: rows.map((row: any) => ({
        id: String(row._id),
        name: row.name,
        email: row.email,
        mobile_number: row.mobile_number,
        business_type: row.business_type,
        status: row.status,
        miraStatus: row.miraStatus ?? null,
        calendar_provider: row.calendar_provider ?? 'native',
        isDemo: row.isDemo === true,
        isActive: row.isActive === true,
        owner: {
          id: row.ownerDoc?._id ? String(row.ownerDoc._id) : '',
          name: row.ownerDoc?.name ?? 'Unknown owner',
          email: row.ownerDoc?.email ?? '',
        },
        subscription: {
          id: row.subscriptionDoc?._id ? String(row.subscriptionDoc._id) : null,
          status: row.subscriptionStatus ?? null,
          currentPeriodStart: this.toIsoOrNull(
            row.subscriptionDoc?.currentPeriodStart,
          ),
          currentPeriodEnd: this.toIsoOrNull(row.subscriptionDoc?.currentPeriodEnd),
          mrr: Number(row.mrr ?? 0),
          billableProvidersCount: Number(row.billableProvidersCount ?? 0),
          providerSeatAmountUsd: Number(row.providerSeatAmountUsd ?? 0),
        },
        bookingsThisMonth: Number(row.bookingsThisMonth ?? 0),
        conversationsThisMonth: Number(row.conversationsThisMonth ?? 0),
        messagesThisMonth: Number(row.messagesThisMonth ?? 0),
        aiResolutionRateEstimate: Number(row.aiResolutionRateEstimate ?? 0),
        openSupportTickets: Number(row.openSupportTickets ?? 0),
        lastActivityAt: this.toIsoOrNull(row.lastActivityAt),
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async findOne(businessId: string): Promise<AdminBusinessDetailResponseDto> {
    const business = await this.requireBusiness(businessId);
    return this.buildDetailResponse(business);
  }

  async getSummary(
    businessId: string,
  ): Promise<AdminBusinessSummaryResponseDto> {
    const objectId = this.toObjectIdOrThrow(businessId, 'businessId');
    await this.ensureBusinessExists(objectId);

    const [
      totalCustomers,
      memberSummary,
      bookingSummary,
      conversationSummary,
      totalMessages,
      paymentSummary,
      supportSummary,
      activitySummary,
    ] = await Promise.all([
      this.customerModel.countDocuments({ business: objectId }),
      this.memberModel.aggregate([
        { $match: { business: objectId } },
        {
          $group: {
            _id: null,
            totalMembers: { $sum: 1 },
            totalProviders: {
              $sum: {
                $cond: [{ $eq: ['$isBookableProvider', true] }, 1, 0],
              },
            },
          },
        },
      ]),
      this.bookingModel.aggregate([
        { $match: { business: objectId } },
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            confirmedBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
            },
            completedBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            cancelledBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
            },
            lastBookingAt: { $max: '$updatedAt' },
          },
        },
      ]),
      this.conversationModel.aggregate([
        { $match: { business: objectId } },
        {
          $group: {
            _id: null,
            totalConversations: { $sum: 1 },
            activeConversations: {
              $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
            },
            resolvedConversations: {
              $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
            },
            lastConversationAt: { $max: '$lastMessageAt' },
          },
        },
      ]),
      this.messageModel.countDocuments({ business: objectId }),
      this.paymentModel.aggregate([
        { $match: { business: objectId } },
        {
          $group: {
            _id: null,
            totalPayments: { $sum: 1 },
            succeededPayments: {
              $sum: { $cond: [{ $eq: ['$status', 'succeeded'] }, 1, 0] },
            },
            failedPayments: {
              $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] },
            },
            totalRevenue: {
              $sum: {
                $cond: [{ $eq: ['$status', 'succeeded'] }, '$amount', 0],
              },
            },
            lastPaymentAt: { $max: '$createdAt' },
          },
        },
      ]),
      this.supportTicketModel.aggregate([
        { $match: { business: objectId } },
        {
          $group: {
            _id: null,
            openSupportTickets: {
              $sum: {
                $cond: [{ $in: ['$status', ['open', 'reviewing']] }, 1, 0],
              },
            },
            criticalSupportTickets: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $in: ['$status', ['open', 'reviewing']] },
                      { $eq: ['$severity', 'critical'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            lastSupportTicketAt: { $max: '$updatedAt' },
          },
        },
      ]),
      this.messageModel.aggregate([
        { $match: { business: objectId } },
        { $group: { _id: null, lastMessageAt: { $max: '$createdAt' } } },
      ]),
    ]);

    return {
      totalCustomers,
      totalMembers: Number(memberSummary[0]?.totalMembers ?? 0),
      totalProviders: Number(memberSummary[0]?.totalProviders ?? 0),
      totalBookings: Number(bookingSummary[0]?.totalBookings ?? 0),
      confirmedBookings: Number(bookingSummary[0]?.confirmedBookings ?? 0),
      completedBookings: Number(bookingSummary[0]?.completedBookings ?? 0),
      cancelledBookings: Number(bookingSummary[0]?.cancelledBookings ?? 0),
      totalConversations: Number(conversationSummary[0]?.totalConversations ?? 0),
      activeConversations: Number(conversationSummary[0]?.activeConversations ?? 0),
      resolvedConversations: Number(
        conversationSummary[0]?.resolvedConversations ?? 0,
      ),
      totalMessages,
      totalPayments: Number(paymentSummary[0]?.totalPayments ?? 0),
      succeededPayments: Number(paymentSummary[0]?.succeededPayments ?? 0),
      failedPayments: Number(paymentSummary[0]?.failedPayments ?? 0),
      totalRevenue: Number(paymentSummary[0]?.totalRevenue ?? 0),
      openSupportTickets: Number(supportSummary[0]?.openSupportTickets ?? 0),
      criticalSupportTickets: Number(
        supportSummary[0]?.criticalSupportTickets ?? 0,
      ),
      lastActivityAt: this.toLatestIso([
        bookingSummary[0]?.lastBookingAt,
        conversationSummary[0]?.lastConversationAt,
        paymentSummary[0]?.lastPaymentAt,
        supportSummary[0]?.lastSupportTicketAt,
        activitySummary[0]?.lastMessageAt,
      ]),
    };
  }

  async getUsage(businessId: string): Promise<AdminBusinessUsageResponseDto> {
    const objectId = this.toObjectIdOrThrow(businessId, 'businessId');
    const business = await this.requireBusiness(businessId);
    const subscription = business.activeSubscription
      ? await this.subscriptionModel.findById(business.activeSubscription).lean().exec()
      : null;
    const { start: monthStart, end: monthEnd } = this.getCurrentMonthRange();

    const [bookingSummary, conversationSummary, messageSummary] = await Promise.all([
      this.bookingModel.aggregate([
        {
          $match: {
            business: objectId,
            startAt: { $gte: monthStart, $lt: monthEnd },
          },
        },
        {
          $group: {
            _id: null,
            bookingsThisMonth: { $sum: 1 },
            confirmedBookingsThisMonth: {
              $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
            },
          },
        },
      ]),
      this.conversationModel.aggregate([
        {
          $match: {
            business: objectId,
            updatedAt: { $gte: monthStart, $lt: monthEnd },
          },
        },
        {
          $group: {
            _id: null,
            conversationsThisMonth: { $sum: 1 },
            aiResolvedConversationsThisMonth: {
              $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
            },
          },
        },
      ]),
      this.messageModel.aggregate([
        {
          $match: {
            business: objectId,
            createdAt: { $gte: monthStart, $lt: monthEnd },
          },
        },
        {
          $group: {
            _id: null,
            messagesThisMonth: { $sum: 1 },
            aiTokensThisMonth: {
              $sum: { $ifNull: ['$aiUsage.totalTokens', 0] },
            },
            aiEstimatedCostUsdThisMonth: {
              $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
            },
          },
        },
      ]),
    ]);

    const bookingsThisMonth = Number(bookingSummary[0]?.bookingsThisMonth ?? 0);
    const confirmedBookingsThisMonth = Number(
      bookingSummary[0]?.confirmedBookingsThisMonth ?? 0,
    );
    const billableProvidersCount = await this.memberModel.countDocuments({
      business: objectId,
      status: 'active',
      isBookableProvider: true,
    });
    const conversationsThisMonth = Number(
      conversationSummary[0]?.conversationsThisMonth ?? 0,
    );
    const aiResolvedConversationsThisMonth = Number(
      conversationSummary[0]?.aiResolvedConversationsThisMonth ?? 0,
    );
    const aiResolutionRateEstimate =
      conversationsThisMonth > 0
        ? aiResolvedConversationsThisMonth / conversationsThisMonth
        : 0;
    const providerSeatAmountUsd = this.resolveProviderSeatAmountUsd(
      subscription,
    );
    const baseSubscriptionAmountUsd =
      providerSeatAmountUsd * billableProvidersCount;
    const confirmedBookingUsageAmountUsd =
      subscription?.planSnapshot?.confirmedBookingUsageAmountCents != null
        ? subscription.planSnapshot.confirmedBookingUsageAmountCents / 100
        : DEFAULT_CONFIRMED_BOOKING_USAGE_USD;
    const estimatedUsageRevenueUsd =
      confirmedBookingsThisMonth * confirmedBookingUsageAmountUsd;
    const totalEstimatedMonthlyRevenueUsd =
      baseSubscriptionAmountUsd + estimatedUsageRevenueUsd;

    return {
      window: 'current_month',
      periodStart: monthStart.toISOString(),
      periodEnd: monthEnd.toISOString(),
      bookingsThisMonth,
      confirmedBookingsThisMonth,
      conversationsThisMonth,
      messagesThisMonth: Number(messageSummary[0]?.messagesThisMonth ?? 0),
      aiResolvedConversationsThisMonth,
      aiResolutionRateEstimate,
      aiTokensThisMonth: Number(messageSummary[0]?.aiTokensThisMonth ?? 0),
      aiCostThisMonth: Number(
        messageSummary[0]?.aiEstimatedCostUsdThisMonth ?? 0,
      ),
      aiEstimatedCostUsdThisMonth: Number(
        messageSummary[0]?.aiEstimatedCostUsdThisMonth ?? 0,
      ),
      baseSubscriptionAmountUsd,
      billableProvidersCount,
      providerSeatAmountUsd,
      providerSeatChargeUsd: baseSubscriptionAmountUsd,
      confirmedBookingUsageAmountUsd,
      usageRevenueEstimateUsd: estimatedUsageRevenueUsd,
      estimatedUsageRevenueUsd,
      totalEstimatedMonthlyRevenueUsd,
      estimatedTotalMonthlyRevenueUsd: totalEstimatedMonthlyRevenueUsd,
    };
  }

  async updateStatus(
    businessId: string,
    status: Business['status'],
    actorUserId?: string,
  ): Promise<AdminBusinessDetailResponseDto> {
    const business = await this.requireBusiness(businessId);
    const update: Record<string, unknown> = {
      status,
      isActive: status === 'active',
    };

    await this.businessModel
      .updateOne({ _id: business._id }, { $set: update })
      .exec();

    this.auditLogsService.log({
      business: business._id,
      user: actorUserId,
      actorType: actorUserId ? 'user' : 'system',
      action: AUDIT_ACTIONS.businessUpdated,
      resource: AUDIT_RESOURCES.business,
      resourceId: business._id,
      before: {
        status: business.status,
        isActive: business.isActive,
      },
      after: {
        status,
        isActive: status === 'active',
      },
      source: AUDIT_SOURCES.api,
    });
    this.contextService.clearCache(business._id);

    const updated = await this.requireBusiness(businessId);
    return this.buildDetailResponse(updated);
  }

  async updateMiraStatus(
    businessId: string,
    miraStatus: NonNullable<Business['miraStatus']>,
    actorUserId?: string,
  ): Promise<AdminBusinessDetailResponseDto> {
    const business = await this.requireBusiness(businessId);

    await this.businessModel
      .updateOne({ _id: business._id }, { $set: { miraStatus } })
      .exec();

    this.auditLogsService.log({
      business: business._id,
      user: actorUserId,
      actorType: actorUserId ? 'user' : 'system',
      action: AUDIT_ACTIONS.businessUpdated,
      resource: AUDIT_RESOURCES.business,
      resourceId: business._id,
      before: {
        miraStatus: business.miraStatus,
      },
      after: {
        miraStatus,
      },
      source: AUDIT_SOURCES.api,
    });
    this.contextService.clearCache(business._id);

    const updated = await this.requireBusiness(businessId);
    return this.buildDetailResponse(updated);
  }

  private async buildDetailResponse(
    business: Record<string, any>,
  ): Promise<AdminBusinessDetailResponseDto> {
    const [
      owner,
      subscription,
      billableProvidersCount,
      latestActivationInvoice,
      latestActivationPaymentAttempt,
    ] = await Promise.all([
      business.owner
        ? this.userModel.findById(business.owner).lean().exec()
        : Promise.resolve(null),
      business.activeSubscription
        ? this.subscriptionModel
            .findById(business.activeSubscription)
            .lean()
            .exec()
        : Promise.resolve(null),
      this.memberModel.countDocuments({
        business: business._id,
        status: 'active',
        isBookableProvider: true,
      }),
      this.businessInvoiceModel
        .findOne({
          business: business._id,
          invoiceType: 'activation',
        })
        .sort({ createdAt: -1, _id: -1 })
        .lean()
        .exec(),
      this.paymentAttemptModel
        .findOne({
          business: business._id,
          trigger: 'activation',
        })
        .sort({ attemptedAt: -1, _id: -1 })
        .lean()
        .exec(),
    ]);
    const providerSeatAmountUsd = this.resolveProviderSeatAmountUsd(subscription);

    return {
      id: String(business._id),
      name: business.name,
      email: business.email,
      mobile_number: business.mobile_number,
      description: business.description ?? null,
      logoUrl: business.logoUrl ?? null,
      address: business.address
        ? {
            street: business.address.street ?? null,
            city: business.address.city ?? null,
            state: business.address.state ?? null,
            zip: business.address.zip ?? null,
            country: business.address.country ?? null,
          }
        : null,
      business_type: business.business_type,
      timezone: business.timezone,
      currency: business.currency,
      status: business.status,
      miraStatus: business.miraStatus ?? null,
      isActive: business.isActive === true,
      isDemo: business.isDemo === true,
      website: business.website ?? null,
      social_media_urls: business.social_media_urls ?? [],
      calendar_provider: business.calendar_provider ?? 'native',
      owner: {
        id: owner?._id ? String(owner._id) : '',
        name: owner?.name ?? 'Unknown owner',
        email: owner?.email ?? '',
      },
      subscription: {
        id: subscription?._id ? String(subscription._id) : null,
        status: subscription?.status ?? null,
        currentPeriodStart: this.toIsoOrNull(subscription?.currentPeriodStart),
        currentPeriodEnd: this.toIsoOrNull(subscription?.currentPeriodEnd),
        mrr: providerSeatAmountUsd * billableProvidersCount,
        billableProvidersCount,
        providerSeatAmountUsd,
      },
      billing: business.billing
        ? {
            stripeCustomerId: business.billing.stripeCustomerId ?? null,
            defaultPaymentMethodId:
              business.billing.defaultPaymentMethodId ?? null,
            setupIntentStatus: business.billing.setupIntentStatus ?? null,
            autoChargeReadyAt: this.toIsoOrNull(
              business.billing.autoChargeReadyAt,
            ),
            paymentMethodCard: business.billing.paymentMethodCard
              ? {
                  brand: business.billing.paymentMethodCard.brand ?? null,
                  last4: business.billing.paymentMethodCard.last4 ?? null,
                  expMonth: business.billing.paymentMethodCard.expMonth ?? null,
                  expYear: business.billing.paymentMethodCard.expYear ?? null,
                  country: business.billing.paymentMethodCard.country ?? null,
                  funding: business.billing.paymentMethodCard.funding ?? null,
                }
              : null,
          }
        : null,
      onboarding: business.onboarding
        ? {
            source: business.onboarding.source ?? null,
            ownerRole: business.onboarding.ownerRole ?? null,
            state: business.onboarding.state ?? null,
            availabilityPreset: business.onboarding.availabilityPreset ?? null,
            preferences: business.onboarding.preferences ?? [],
            businessHoursSeededAt: this.toIsoOrNull(
              business.onboarding.businessHoursSeededAt,
            ),
            activationRequestedAt: this.toIsoOrNull(
              business.onboarding.activationRequestedAt,
            ),
            setupStatus: business.onboarding.setupStatus
              ? {
                  businessCreated:
                    business.onboarding.setupStatus.businessCreated === true,
                  availabilityConfigured:
                    business.onboarding.setupStatus.availabilityConfigured ===
                    true,
                  businessHoursSeeded:
                    business.onboarding.setupStatus.businessHoursSeeded ===
                    true,
                  aiSettingsCreated:
                    business.onboarding.setupStatus.aiSettingsCreated === true,
                  billingMethodSaved:
                    business.onboarding.setupStatus.billingMethodSaved === true,
                  billingConsentAccepted:
                    business.onboarding.setupStatus.billingConsentAccepted ===
                    true,
                  miraStandardAccepted:
                    business.onboarding.setupStatus.miraStandardAccepted ===
                    true,
                  activated: business.onboarding.setupStatus.activated === true,
                }
              : null,
            activatedAt: this.toIsoOrNull(business.onboarding.activatedAt),
          }
        : null,
      integrations: {
        stripeConnectAccountId: business.stripeConnectAccountId ?? null,
        twilioMobileNumber: business.twilioMobileNumber ?? null,
        twilioProvisionStatus: subscription?.twilioProvisioningStatus ?? null,
        squareMerchantId: business.square?.merchant_id ?? null,
        squareLocationId: business.square?.location_id ?? null,
        squareEnvironment: business.square?.environment ?? null,
      },
      latestActivationInvoice: latestActivationInvoice
        ? {
            id: String(latestActivationInvoice._id),
            status: latestActivationInvoice.status,
            invoiceType: latestActivationInvoice.invoiceType,
            amountUsd: Number(
              latestActivationInvoice.totals?.totalUsd ??
                latestActivationInvoice.summary?.totalUsd ??
                0,
            ),
            dueAt: this.toIsoOrNull(latestActivationInvoice.dueAt),
            paidAt: this.toIsoOrNull(latestActivationInvoice.paidAt),
            paymentIntentId:
              latestActivationInvoice.stripe?.paymentIntentId ?? null,
            paymentLinkUrl:
              latestActivationInvoice.manualPayment?.paymentLinkUrl ?? null,
            lastFailureMessage:
              latestActivationInvoice.payment?.lastFailureMessage ?? null,
          }
        : null,
      latestActivationPaymentAttempt: latestActivationPaymentAttempt
        ? {
            id: String(latestActivationPaymentAttempt._id),
            status: latestActivationPaymentAttempt.status,
            trigger: latestActivationPaymentAttempt.trigger,
            amountUsd: Number(latestActivationPaymentAttempt.amountUsd ?? 0),
            attemptedAt: new Date(
              latestActivationPaymentAttempt.attemptedAt,
            ).toISOString(),
            completedAt: this.toIsoOrNull(
              latestActivationPaymentAttempt.completedAt,
            ),
            paymentIntentId:
              latestActivationPaymentAttempt.stripe?.paymentIntentId ?? null,
            paymentMethodId:
              latestActivationPaymentAttempt.stripe?.paymentMethodId ?? null,
            failureCode: latestActivationPaymentAttempt.failureCode ?? null,
            failureMessage:
              latestActivationPaymentAttempt.failureMessage ?? null,
          }
        : null,
      twilioProvisioning: subscription
        ? {
            status: subscription.twilioProvisioningStatus ?? 'not_started',
            phoneNumber: subscription.twilioNumberProvisioned ?? null,
            phoneNumberSid: subscription.twilioPhoneNumberSid ?? null,
            messagingServiceSid:
              subscription.twilioMessagingServiceSid ?? null,
            campaignLinkedAt: this.toIsoOrNull(
              subscription.campaignLinkedAt,
            ),
            provisionedAt: this.toIsoOrNull(
              subscription.twilioProvisionedAt,
            ),
            failureMessage: subscription.twilioProvisioningError ?? null,
          }
        : null,
      createdAt: this.toIsoOrNull(business.createdAt),
      updatedAt: this.toIsoOrNull(business.updatedAt),
    };
  }

  private resolveProviderSeatAmountUsd(
    subscription: Record<string, any> | null,
  ): number {
    if (subscription?.planSnapshot?.providerSeatAmountCents != null) {
      return subscription.planSnapshot.providerSeatAmountCents / 100;
    }

    if (subscription?.planSnapshot?.baseAmountCents != null) {
      return subscription.planSnapshot.baseAmountCents / 100;
    }

    if (subscription?.status) {
      return ACTIVE_SUBSCRIPTION_MRR_STATUSES.includes(subscription.status)
        ? DEFAULT_PROVIDER_SEAT_USD
        : 0;
    }

    return 0;
  }

  private getCurrentMonthRange(): { start: Date; end: Date } {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return { start, end };
  }

  private async requireBusiness(
    businessId: string,
  ): Promise<Record<string, any>> {
    const objectId = this.toObjectIdOrThrow(businessId, 'businessId');
    const business = await this.businessModel.findById(objectId).lean().exec();

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    return business;
  }

  private async ensureBusinessExists(objectId: Types.ObjectId): Promise<void> {
    const exists = await this.businessModel.exists({ _id: objectId }).exec();
    if (!exists) {
      throw new NotFoundException('Business not found');
    }
  }

  private toObjectIdOrThrow(value: string, fieldName: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }

    return new Types.ObjectId(value);
  }

  private toIsoOrNull(value?: Date | string | null): string | null {
    if (!value) {
      return null;
    }

    return new Date(value).toISOString();
  }

  private toLatestIso(values: Array<Date | string | null | undefined>): string | null {
    const valid = values.filter(Boolean).map((value) => new Date(value as any));
    if (!valid.length) {
      return null;
    }

    valid.sort((a, b) => b.getTime() - a.getTime());
    return valid[0].toISOString();
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
