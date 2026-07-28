import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import {
  Booking,
  BookingDocument,
} from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessDocument,
} from '../../businesses/schemas/business.schema';
import {
  Conversation,
  ConversationDocument,
} from '../../conversations/schemas/conversation.schema';
import {
  Customer,
  CustomerDocument,
} from '../../customers/schemas/customer.schema';
import {
  CustomerFeedback,
  CustomerFeedbackDocument,
} from '../../feedback/schemas/customer-feedback.schema';
import {
  Payment,
  PaymentDocument,
} from '../../payments/schemas/payment.schema';
import {
  AdminGuestBookingsQueryDto,
  AdminGuestBookingsResponseDto,
  AdminGuestConversationsQueryDto,
  AdminGuestConversationsResponseDto,
  AdminGuestDetailResponseDto,
  AdminGuestFeedbackQueryDto,
  AdminGuestFeedbackResponseDto,
  AdminGuestListItemDto,
  AdminGuestPaymentsQueryDto,
  AdminGuestPaymentsResponseDto,
  AdminGuestRelatedQueryDto,
  AdminGuestTimelineResponseDto,
  AdminGuestsListResponseDto,
  AdminGuestsQueryDto,
} from './dto';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';

@Injectable()
export class AdminGuestsService {
  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(CustomerFeedback.name)
    private readonly customerFeedbackModel: Model<CustomerFeedbackDocument>,
  ) {}

  async findAll(
    query: AdminGuestsQueryDto,
  ): Promise<AdminGuestsListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;

    const match: Record<string, unknown> = {};
    if (typeof query.vip === 'boolean') {
      match.vip = query.vip;
    }

    if (query.businessId) {
      if (!Types.ObjectId.isValid(query.businessId)) {
        throw new BadRequestException('Invalid businessId');
      }
      match.business = new Types.ObjectId(query.businessId);
    }

    const search = query.search?.trim();
    if (search) {
      const regex = new RegExp(this.escapeRegex(search), 'i');
      match.$or = [{ name: regex }, { email: regex }, { mobile_number: regex }];
    }

    const total = await this.customerModel.countDocuments(match).exec();
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy || 'createdAt';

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
          from: 'bookings',
          let: { customerId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$customer', '$$customerId'] } } },
            {
              $group: {
                _id: null,
                totalBookings: { $sum: 1 },
                completedBookings: {
                  $sum: {
                    $cond: [{ $eq: ['$status', 'completed'] }, 1, 0],
                  },
                },
                actualRevenueGenerated: {
                  $sum: {
                    $cond: [
                      {
                        $or: [
                          { $eq: ['$status', 'completed'] },
                          { $eq: ['$paymentStatus', 'paid'] },
                        ],
                      },
                      '$amount',
                      0,
                    ],
                  },
                },
                expectedRevenueGenerated: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$status', 'confirmed'] },
                          { $ne: ['$paymentStatus', 'paid'] },
                        ],
                      },
                      '$amount',
                      0,
                    ],
                  },
                },
                lastBookingAt: { $max: '$startAt' },
              },
            },
          ],
          as: 'bookingStats',
        },
      },
      {
        $lookup: {
          from: 'conversations',
          let: { customerId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$customer', '$$customerId'] } } },
            {
              $group: {
                _id: null,
                totalConversations: { $sum: 1 },
                lastConversationAt: { $max: '$lastMessageAt' },
              },
            },
          ],
          as: 'conversationStats',
        },
      },
      {
        $addFields: {
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          bookingStats: { $arrayElemAt: ['$bookingStats', 0] },
          conversationStats: { $arrayElemAt: ['$conversationStats', 0] },
        },
      },
      {
        $addFields: {
          totalBookings: { $ifNull: ['$bookingStats.totalBookings', 0] },
          completedBookings: {
            $ifNull: ['$bookingStats.completedBookings', 0],
          },
          actualRevenueGenerated: {
            $ifNull: ['$bookingStats.actualRevenueGenerated', 0],
          },
          expectedRevenueGenerated: {
            $ifNull: ['$bookingStats.expectedRevenueGenerated', 0],
          },
          lastBookingAt: '$bookingStats.lastBookingAt',
          totalConversations: {
            $ifNull: ['$conversationStats.totalConversations', 0],
          },
          lastConversationAt: '$conversationStats.lastConversationAt',
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          mobile_number: 1,
          email: 1,
          vip: 1,
          createdAt: 1,
          totalBookings: 1,
          completedBookings: 1,
          actualRevenueGenerated: 1,
          expectedRevenueGenerated: 1,
          lastBookingAt: 1,
          totalConversations: 1,
          lastConversationAt: 1,
          business: {
            id: '$businessDoc._id',
            name: '$businessDoc.name',
            status: '$businessDoc.status',
          },
        },
      },
      { $sort: { [sortField]: sortDirection, _id: -1 } },
      { $skip: skip },
      { $limit: limit },
    ];

    const rows = await this.customerModel.aggregate(pipeline).exec();
    const data: AdminGuestListItemDto[] = rows.map((row: any) => ({
      id: String(row._id),
      name: row.name,
      mobile_number: row.mobile_number,
      email: row.email ?? null,
      vip: row.vip === true,
      business: {
        id: row.business?.id ? String(row.business.id) : '',
        name: row.business?.name ?? 'Unknown business',
        status: row.business?.status ?? null,
      },
      totalBookings: Number(row.totalBookings ?? 0),
      completedBookings: Number(row.completedBookings ?? 0),
      totalConversations: Number(row.totalConversations ?? 0),
      actualRevenueGenerated: Number(row.actualRevenueGenerated ?? 0),
      expectedRevenueGenerated: Number(row.expectedRevenueGenerated ?? 0),
      lastBookingAt: this.toIsoOrNull(row.lastBookingAt),
      lastConversationAt: this.toIsoOrNull(row.lastConversationAt),
      createdAt: this.toIsoOrNull(row.createdAt),
    }));

    return {
      data,
      pagination: buildAdminPagination({ page, limit }, total, data.length),
    };
  }

  async findOne(customerId: string): Promise<AdminGuestDetailResponseDto> {
    const customer = await this.requireCustomer(customerId);

    const [
      business,
      bookingSummary,
      conversationSummary,
      paymentSummary,
      feedbackSummary,
      latestBooking,
      latestConversation,
      latestPayment,
      latestFeedback,
    ] = await Promise.all([
      this.businessModel.findById(customer.business).lean().exec(),
      this.bookingModel.aggregate([
        { $match: { customer: new Types.ObjectId(customerId) } },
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
            noShowBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'no_show'] }, 1, 0] },
            },
            actualRevenueGenerated: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      { $eq: ['$status', 'completed'] },
                      { $eq: ['$paymentStatus', 'paid'] },
                    ],
                  },
                  '$amount',
                  0,
                ],
              },
            },
            expectedRevenueGenerated: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$status', 'confirmed'] },
                      { $ne: ['$paymentStatus', 'paid'] },
                    ],
                  },
                  '$amount',
                  0,
                ],
              },
            },
            lastBookingAt: { $max: '$startAt' },
          },
        },
      ]),
      this.conversationModel.aggregate([
        { $match: { customer: new Types.ObjectId(customerId) } },
        {
          $group: {
            _id: null,
            totalConversations: { $sum: 1 },
            activeConversations: {
              $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
            },
            lastConversationAt: { $max: '$lastMessageAt' },
          },
        },
      ]),
      this.paymentModel.aggregate([
        { $match: { customer: new Types.ObjectId(customerId) } },
        {
          $group: {
            _id: null,
            paymentCount: { $sum: 1 },
            successfulPaymentCount: {
              $sum: { $cond: [{ $eq: ['$status', 'succeeded'] }, 1, 0] },
            },
            totalPaidAmount: {
              $sum: {
                $cond: [{ $eq: ['$status', 'succeeded'] }, '$amount', 0],
              },
            },
            lastPaymentAt: { $max: '$createdAt' },
          },
        },
      ]),
      this.customerFeedbackModel.aggregate([
        { $match: { customer: new Types.ObjectId(customerId) } },
        {
          $group: {
            _id: null,
            feedbackCount: { $sum: 1 },
            lastFeedbackAt: { $max: '$createdAt' },
          },
        },
      ]),
      this.bookingModel
        .findOne({ customer: customer._id })
        .sort({ startAt: -1, _id: -1 })
        .lean()
        .exec(),
      this.conversationModel
        .findOne({ customer: customer._id })
        .sort({ lastMessageAt: -1, _id: -1 })
        .lean()
        .exec(),
      this.paymentModel
        .findOne({ customer: customer._id })
        .sort({ createdAt: -1, _id: -1 })
        .lean()
        .exec(),
      this.customerFeedbackModel
        .findOne({ customer: customer._id })
        .sort({ createdAt: -1, _id: -1 })
        .lean()
        .exec(),
    ]);

    const bookingStats = bookingSummary[0];
    const conversationStats = conversationSummary[0];
    const paymentStats = paymentSummary[0];
    const feedbackStats = feedbackSummary[0];

    return {
      profile: {
        id: String(customer._id),
        name: customer.name,
        mobile_number: customer.mobile_number,
        email: customer.email ?? null,
        vip: customer.vip === true,
        business: {
          id: business?._id ? String(business._id) : String(customer.business),
          name: business?.name ?? 'Unknown business',
          status: business?.status ?? null,
          miraStatus: business?.miraStatus ?? null,
        },
        tags: customer.tags ?? [],
        preferences: customer.preferences ?? [],
        tone: customer.tone ?? null,
        preferredTimeWindow: customer.preferredTimeWindow ?? null,
        preferredService: customer.preferredService ?? null,
        preferredStaff: customer.preferredStaff ?? null,
        preferredContactMethod: customer.preferredContactMethod ?? null,
        communicationStyle: customer.communicationStyle ?? null,
        bookingLeadTime: customer.bookingLeadTime ?? null,
        budgetPreference: customer.budgetPreference ?? null,
        preferredDays: customer.preferredDays ?? [],
        visitGoals: customer.visitGoals ?? [],
        avoidNotes: customer.avoidNotes ?? [],
        memoryNotes: customer.memoryNotes ?? [],
        inferredNeeds: customer.inferredNeeds ?? [],
        painPoints: customer.painPoints ?? [],
        objections: customer.objections ?? [],
        decisionDrivers: customer.decisionDrivers ?? [],
        engagementLevel: customer.engagementLevel ?? null,
        bookingInsights: customer.bookingInsights
          ? {
              lastServiceBooked:
                customer.bookingInsights.lastServiceBooked ?? null,
              mostFrequentService:
                customer.bookingInsights.mostFrequentService ?? null,
              preferredCategory:
                customer.bookingInsights.preferredCategory ?? null,
              serviceConsistencyScore:
                customer.bookingInsights.serviceConsistencyScore ?? null,
              categoryConsistencyScore:
                customer.bookingInsights.categoryConsistencyScore ?? null,
              lastBookingStatus:
                customer.bookingInsights.lastBookingStatus ?? null,
              updatedAt: this.toIsoOrNull(customer.bookingInsights.updatedAt),
            }
          : null,
        feedbackCompletedBookingFlows:
          customer.feedbackCompletedBookingFlows ?? null,
        feedbackPromptedAt: this.toIsoOrNull(customer.feedbackPromptedAt),
        feedbackPromptedBookingFlowCount:
          customer.feedbackPromptedBookingFlowCount ?? null,
        feedbackPromptToken: customer.feedbackPromptToken ?? null,
        demoLimit: customer.demoLimit
          ? {
              reachedAt: this.toIsoOrNull(customer.demoLimit.reachedAt),
              notifiedAt: this.toIsoOrNull(customer.demoLimit.notifiedAt),
              reason: customer.demoLimit.reason ?? null,
              limitValue: customer.demoLimit.limitValue ?? null,
            }
          : null,
        stripe: customer.stripe
          ? {
              customerId: customer.stripe.customerId ?? null,
              defaultPaymentMethodId:
                customer.stripe.defaultPaymentMethodId ?? null,
              brand: customer.stripe.brand ?? null,
              last4: customer.stripe.last4 ?? null,
            }
          : null,
        squareCustomerId: customer.squareCustomerId ?? null,
        lastSyncedAt: this.toIsoOrNull(customer.lastSyncedAt),
        createdAt: this.toIsoOrNull((customer as any).createdAt),
        updatedAt: this.toIsoOrNull((customer as any).updatedAt),
      },
      summary: {
        totalBookings: bookingStats?.totalBookings ?? 0,
        confirmedBookings: bookingStats?.confirmedBookings ?? 0,
        completedBookings: bookingStats?.completedBookings ?? 0,
        cancelledBookings: bookingStats?.cancelledBookings ?? 0,
        noShowBookings: bookingStats?.noShowBookings ?? 0,
        totalConversations: conversationStats?.totalConversations ?? 0,
        activeConversations: conversationStats?.activeConversations ?? 0,
        paymentCount: paymentStats?.paymentCount ?? 0,
        successfulPaymentCount: paymentStats?.successfulPaymentCount ?? 0,
        totalPaidAmount: paymentStats?.totalPaidAmount ?? 0,
        actualRevenueGenerated: Number(
          bookingStats?.actualRevenueGenerated ?? 0,
        ),
        expectedRevenueGenerated: Number(
          bookingStats?.expectedRevenueGenerated ?? 0,
        ),
        feedbackCount: feedbackStats?.feedbackCount ?? 0,
        lastBookingAt: this.toIsoOrNull(bookingStats?.lastBookingAt),
        lastConversationAt: this.toIsoOrNull(
          conversationStats?.lastConversationAt,
        ),
        lastPaymentAt: this.toIsoOrNull(paymentStats?.lastPaymentAt),
        lastFeedbackAt: this.toIsoOrNull(feedbackStats?.lastFeedbackAt),
      },
      latestActivity: {
        booking: latestBooking
          ? {
              id: String(latestBooking._id),
              status: latestBooking.status,
              source: latestBooking.source,
              amount: latestBooking.amount,
              currency: latestBooking.currency,
              paymentStatus: latestBooking.paymentStatus,
              startAt: this.toIsoOrNull(latestBooking.startAt),
              endAt: this.toIsoOrNull(latestBooking.endAt),
              createdAt: this.toIsoOrNull((latestBooking as any).createdAt),
            }
          : null,
        conversation: latestConversation
          ? {
              id: String(latestConversation._id),
              channel: latestConversation.channel,
              status: latestConversation.status,
              disable_ai_agent: latestConversation.disable_ai_agent === true,
              lastMessageAt: this.toIsoOrNull(latestConversation.lastMessageAt),
              lastMessagePreview: latestConversation.lastMessagePreview ?? null,
              createdAt: this.toIsoOrNull(
                (latestConversation as any).createdAt,
              ),
            }
          : null,
        payment: latestPayment
          ? {
              id: String(latestPayment._id),
              bookingId: latestPayment.booking
                ? String(latestPayment.booking)
                : null,
              amount: latestPayment.amount,
              currency: latestPayment.currency,
              status: latestPayment.status,
              receiptUrl: latestPayment.stripe?.receiptUrl ?? null,
              createdAt: this.toIsoOrNull((latestPayment as any).createdAt),
            }
          : null,
        feedback: latestFeedback
          ? {
              id: String(latestFeedback._id),
              source: latestFeedback.source,
              bookingExperience: latestFeedback.bookingExperience,
              understoodRequest: latestFeedback.understoodRequest ?? null,
              wouldUseAgain: latestFeedback.wouldUseAgain ?? null,
              likedMost: latestFeedback.likedMost ?? null,
              createdAt: this.toIsoOrNull((latestFeedback as any).createdAt),
            }
          : null,
      },
    };
  }

  async getTimeline(
    customerId: string,
    query: AdminGuestRelatedQueryDto,
  ): Promise<AdminGuestTimelineResponseDto> {
    const customer = await this.requireCustomer(customerId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const [bookings, conversations, payments, feedback] =
      await Promise.all([
        this.bookingModel
          .find(this.withDateRange({ customer: customer._id }, 'startAt', dateRange))
          .sort({ startAt: -1, _id: -1 })
          .lean()
          .exec(),
        this.conversationModel
          .find(
            this.withDateRange({ customer: customer._id }, 'lastMessageAt', dateRange),
          )
          .sort({ lastMessageAt: -1, _id: -1 })
          .lean()
          .exec(),
        this.paymentModel
          .find(this.withDateRange({ customer: customer._id }, 'createdAt', dateRange))
          .sort({ createdAt: -1, _id: -1 })
          .lean()
          .exec(),
        this.customerFeedbackModel
          .find(this.withDateRange({ customer: customer._id }, 'createdAt', dateRange))
          .sort({ createdAt: -1, _id: -1 })
          .lean()
          .exec(),
      ]);

    const items = [
      ...bookings.map((booking: any) => ({
        type: 'booking' as const,
        id: String(booking._id),
        occurredAt:
          this.toIsoOrNull(booking.startAt) ??
          this.toIsoOrNull(booking.createdAt) ??
          new Date().toISOString(),
        title: `Booking ${booking.status}`,
        subtitle: `${booking.source} | ${booking.amount ?? 0} ${booking.currency ?? 'USD'}`,
        status: booking.status,
        href: `/admin/bookings/${booking._id}`,
      })),
      ...conversations.map((conversation: any) => ({
        type: 'conversation' as const,
        id: String(conversation._id),
        occurredAt: this.toIsoOrNull(conversation.lastMessageAt) ?? this.toIsoOrNull(conversation.createdAt) ?? new Date().toISOString(),
        title: `Conversation ${conversation.status}`,
        subtitle: conversation.lastMessagePreview ?? conversation.channel,
        status: conversation.status,
        href: `/admin/conversations/${conversation._id}`,
      })),
      ...payments.map((payment: any) => ({
        type: 'payment' as const,
        id: String(payment._id),
        occurredAt: this.toIsoOrNull(payment.createdAt) ?? new Date().toISOString(),
        title: `Payment ${payment.status}`,
        subtitle: `${payment.amount ?? 0} ${payment.currency ?? 'USD'}`,
        status: payment.status,
        href: `/admin/billing/payments/${payment._id}`,
      })),
      ...feedback.map((entry: any) => ({
        type: 'feedback' as const,
        id: String(entry._id),
        occurredAt: this.toIsoOrNull(entry.createdAt) ?? new Date().toISOString(),
        title: `Feedback ${entry.bookingExperience}`,
        subtitle: entry.likedMost ?? entry.source,
        status: entry.bookingExperience,
        href: `/admin/feedback/${entry._id}`,
      })),
    ]
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

    const paged = items.slice(skip, skip + limit);

    return {
      data: paged,
      pagination: buildAdminPagination({ page, limit }, items.length, paged.length),
    };
  }

  async getConversations(
    customerId: string,
    query: AdminGuestConversationsQueryDto,
  ): Promise<AdminGuestConversationsResponseDto> {
    const customer = await this.requireCustomer(customerId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'lastMessageAt';
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });
    const search = query.search?.trim();
    const regex = search ? new RegExp(this.escapeRegex(search), 'i') : null;

    const match: Record<string, unknown> = {
      customer: customer._id,
    };
    if (query.channel) {
      match.channel = query.channel;
    }
    if (query.status) {
      match.status = query.status;
    }

    const pipeline: PipelineStage[] = [
      { $match: match as any },
      {
        $lookup: {
          from: 'messages',
          let: { conversationId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$conversation', '$$conversationId'] },
              },
            },
            { $sort: { createdAt: 1, _id: 1 } },
            {
              $group: {
                _id: null,
                aiCostUsd: { $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] } },
                aiTotalTokens: { $sum: { $ifNull: ['$aiUsage.totalTokens', 0] } },
                messageCount: { $sum: 1 },
              },
            },
          ],
          as: 'messageStats',
        },
      },
      {
        $addFields: {
          messageStats: { $arrayElemAt: ['$messageStats', 0] },
          aiCostUsd: { $ifNull: ['$messageStats.aiCostUsd', 0] },
          aiTotalTokens: { $ifNull: ['$messageStats.aiTotalTokens', 0] },
          messageCount: { $ifNull: ['$messageStats.messageCount', 0] },
          intentEstimate: null,
          lastActivityAt: { $ifNull: ['$lastMessageAt', '$createdAt'] },
        },
      },
    ];

    if (dateRange.from || dateRange.to) {
      const dateMatch: Record<string, unknown> = {};
      if (dateRange.from) {
        dateMatch.$gte = dateRange.from;
      }
      if (dateRange.to) {
        dateMatch.$lt = dateRange.to;
      }
      pipeline.push({
        $match: {
          lastActivityAt: dateMatch,
        } as any,
      });
    }

    if (regex) {
      pipeline.push({
        $match: {
          lastMessagePreview: regex,
        } as any,
      });
    }

    const countResult = await this.conversationModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.conversationModel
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
        channel: row.channel,
        status: row.status,
        intentEstimate: row.intentEstimate ?? null,
        lastMessagePreview: row.lastMessagePreview ?? null,
        createdAt: this.toIsoOrNull(row.createdAt),
        lastActivityAt: this.toIsoOrNull(row.lastActivityAt),
        aiCostUsd: Number(row.aiCostUsd ?? 0),
        aiTotalTokens: Number(row.aiTotalTokens ?? 0),
        messageCount: Number(row.messageCount ?? 0),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getBookings(
    customerId: string,
    query: AdminGuestBookingsQueryDto,
  ): Promise<AdminGuestBookingsResponseDto> {
    const customer = await this.requireCustomer(customerId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'startAt';
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });
    const search = query.search?.trim();
    const regex = search ? new RegExp(this.escapeRegex(search), 'i') : null;

    const match: Record<string, unknown> = {
      customer: customer._id,
    };
    if (query.status) {
      match.status = query.status;
    }
    if (query.source) {
      match.source = query.source;
    }
    if (query.paymentStatus) {
      match.paymentStatus = query.paymentStatus;
    }
    if (dateRange.from || dateRange.to) {
      match.startAt = {};
      if (dateRange.from) {
        (match.startAt as Record<string, unknown>).$gte = dateRange.from;
      }
      if (dateRange.to) {
        (match.startAt as Record<string, unknown>).$lt = dateRange.to;
      }
    }

    const pipeline: PipelineStage[] = [
      { $match: match as any },
      {
        $lookup: {
          from: 'members',
          localField: 'provider',
          foreignField: '_id',
          as: 'providerDoc',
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
          from: 'conversations',
          let: { businessId: '$business', customerId: '$customer' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$business', '$$businessId'] },
                    { $eq: ['$customer', '$$customerId'] },
                  ],
                },
              },
            },
            { $sort: { lastMessageAt: -1, _id: -1 } },
            { $limit: 1 },
          ],
          as: 'relatedConversationDoc',
        },
      },
      {
        $addFields: {
          providerDoc: { $arrayElemAt: ['$providerDoc', 0] },
          serviceDoc: { $arrayElemAt: ['$serviceDoc', 0] },
          relatedConversationDoc: { $arrayElemAt: ['$relatedConversationDoc', 0] },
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

    if (regex) {
      pipeline.push({
        $match: {
          $or: [
            { notes: regex },
            { 'providerDoc.providerDisplayName': regex },
            { 'providerUserDoc.name': regex },
            { 'serviceDoc.name': regex },
          ],
        } as any,
      });
    }

    const countResult = await this.bookingModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.bookingModel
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
        provider: {
          id: row.providerDoc?._id ? String(row.providerDoc._id) : null,
          name:
            row.providerDoc?.providerDisplayName ??
            row.providerUserDoc?.name ??
            null,
        },
        service: {
          id: row.serviceDoc?._id ? String(row.serviceDoc._id) : '',
          name: row.serviceDoc?.name ?? 'Unknown service',
        },
        status: row.status,
        source: row.source,
        paymentStatus: row.paymentStatus,
        amount: Number(row.amount ?? 0),
        currency: row.currency ?? 'USD',
        startAt: this.toIsoOrNull(row.startAt),
        endAt: this.toIsoOrNull(row.endAt),
        relatedConversationId: row.relatedConversationDoc?._id
          ? String(row.relatedConversationDoc._id)
          : null,
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getPayments(
    customerId: string,
    query: AdminGuestPaymentsQueryDto,
  ): Promise<AdminGuestPaymentsResponseDto> {
    const customer = await this.requireCustomer(customerId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'createdAt';
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const match: Record<string, unknown> = {
      customer: customer._id,
    };
    if (query.status) {
      match.status = query.status;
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
    if (query.search?.trim()) {
      const regex = new RegExp(this.escapeRegex(query.search.trim()), 'i');
      match.$or = [
        { refundReason: regex },
        { 'stripe.paymentIntentId': regex },
        { 'stripe.checkoutSessionId': regex },
      ];
    }

    const total = await this.paymentModel.countDocuments(match).exec();
    const rows = await this.paymentModel
      .find(match)
      .sort({ [sortField]: sortDirection, _id: -1 } as any)
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();

    return {
      data: rows.map((row: any) => ({
        id: String(row._id),
        bookingId: row.booking ? String(row.booking) : null,
        amount: Number(row.amount ?? 0),
        currency: row.currency ?? 'USD',
        status: row.status,
        receiptUrl: row.stripe?.receiptUrl ?? null,
        refundReason: row.refundReason ?? null,
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getFeedback(
    customerId: string,
    query: AdminGuestFeedbackQueryDto,
  ): Promise<AdminGuestFeedbackResponseDto> {
    const customer = await this.requireCustomer(customerId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'createdAt';
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const match: Record<string, unknown> = {
      customer: customer._id,
    };
    if (query.bookingExperience) {
      match.bookingExperience = query.bookingExperience;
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
    if (query.search?.trim()) {
      const regex = new RegExp(this.escapeRegex(query.search.trim()), 'i');
      match.$or = [
        { likedMost: regex },
        { confusingOrNeedsImprovement: regex },
        { source: regex },
      ];
    }

    const total = await this.customerFeedbackModel.countDocuments(match).exec();
    const rows = await this.customerFeedbackModel
      .find(match)
      .sort({ [sortField]: sortDirection, _id: -1 } as any)
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();

    return {
      data: rows.map((row: any) => ({
        id: String(row._id),
        source: row.source,
        bookingExperience: row.bookingExperience,
        understoodRequest: row.understoodRequest ?? null,
        wouldUseAgain: row.wouldUseAgain ?? null,
        likedMost: row.likedMost ?? null,
        attachmentCount: Array.isArray(row.attachments) ? row.attachments.length : 0,
        conversationId: row.conversation ? String(row.conversation) : null,
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  private async requireCustomer(customerId: string): Promise<Record<string, any>> {
    if (!Types.ObjectId.isValid(customerId)) {
      throw new BadRequestException('Invalid customerId');
    }

    const customer = await this.customerModel.findById(customerId).lean().exec();
    if (!customer) {
      throw new NotFoundException('Guest not found');
    }

    return customer;
  }

  private withDateRange(
    base: Record<string, unknown>,
    field: string,
    dateRange: { from?: Date; to?: Date },
  ): Record<string, unknown> {
    const match = { ...base };
    if (dateRange.from || dateRange.to) {
      match[field] = {};
      if (dateRange.from) {
        (match[field] as Record<string, unknown>).$gte = dateRange.from;
      }
      if (dateRange.to) {
        (match[field] as Record<string, unknown>).$lt = dateRange.to;
      }
    }
    return match;
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private toIsoOrNull(
    value?: Date | string | number | null,
  ): string | null {
    if (!value) {
      return null;
    }

    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date.toISOString();
  }
}
