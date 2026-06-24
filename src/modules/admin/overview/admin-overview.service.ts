import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  AdminHealthSummaryResponse,
} from '../common/types';
import { AdminHealthService } from '../health/admin-health.service';
import {
  Business,
  BusinessDocument,
} from '../../businesses/schemas/business.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from '../../businesses/schemas/subscription.schema';
import { Booking, BookingDocument } from '../../bookings/schemas/booking.schema';
import {
  Conversation,
  ConversationDocument,
} from '../../conversations/schemas/conversation.schema';
import { Message, MessageDocument } from '../../messages/schemas/message.schema';
import { Payment, PaymentDocument } from '../../payments/schemas/payment.schema';
import {
  SupportTicket,
  SupportTicketDocument,
} from '../../support-tickets/schemas/support-ticket.schema';
import { normalizeAdminDateRange } from '../common/utils';
import { AdminOverviewQueryDto, AdminOverviewResponseDto } from './dto';

const ACTIVE_SUBSCRIPTION_MRR_STATUSES = [
  'paid',
  'active',
  'trialing',
  'unpaid',
  'past_due',
  'paused',
];

const DEFAULT_PROVIDER_SEAT_USD = 50;

@Injectable()
export class AdminOverviewService {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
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
    private readonly adminHealthService: AdminHealthService,
  ) {}

  async getOverview(
    query: AdminOverviewQueryDto,
  ): Promise<AdminOverviewResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const dayBuckets = this.buildDailyBuckets(start, end);
    const [health, businessCounts, mrrResult, bookingSummary, conversationSummary, messageSummary, supportSummary, failedPaymentsCount, revenueTrend, bookingsTrend, conversationsTrend, messagesTrend, aiCostTrend, recentBusinesses, criticalTickets, failedPayments] =
      await Promise.all([
        this.adminHealthService.check(),
        this.getBusinessCounts(),
        this.getMrr(),
        this.getBookingSummary(start, end),
        this.getConversationSummary(start, end),
        this.getMessageSummary(start, end),
        this.getSupportSummary(),
        this.paymentModel.countDocuments({
          status: 'failed',
          createdAt: { $gte: start, $lt: end },
        }),
        this.getRevenueTrend(start, end),
        this.getBookingsTrend(start, end),
        this.getConversationsTrend(start, end),
        this.getMessagesTrend(start, end),
        this.getAiCostTrend(start, end),
        this.getRecentBusinesses(query.recentBusinessesLimit ?? 5),
        this.getCriticalTickets(query.criticalTicketsLimit ?? 5),
        this.getFailedPayments(query.failedPaymentsLimit ?? 5, start, end),
      ]);

    const trendMap = new Map<string, {
      date: string;
      revenue: number;
      bookings: number;
      conversations: number;
      messages: number;
      aiCostUsd: number;
    }>();

    for (const day of dayBuckets) {
      trendMap.set(day, {
        date: day,
        revenue: 0,
        bookings: 0,
        conversations: 0,
        messages: 0,
        aiCostUsd: 0,
      });
    }

    this.mergeTrend(trendMap, revenueTrend, 'revenue');
    this.mergeTrend(trendMap, bookingsTrend, 'bookings');
    this.mergeTrend(trendMap, conversationsTrend, 'conversations');
    this.mergeTrend(trendMap, messagesTrend, 'messages');
    this.mergeTrend(trendMap, aiCostTrend, 'aiCostUsd');

    const metrics = {
      totalBusinesses: businessCounts.totalBusinesses,
      activeBusinesses: businessCounts.activeBusinesses,
      trialBusinesses: null,
      pausedBusinesses: businessCounts.pausedBusinesses,
      churnedBusinesses: businessCounts.churnedBusinesses,
      mrr: mrrResult.mrr,
      arr: mrrResult.mrr * 12,
      bookingsInRange: bookingSummary.bookingsInRange,
      conversationsInRange: conversationSummary.conversationsInRange,
      messagesInRange: messageSummary.messagesInRange,
      aiResolutionRateEstimate:
        conversationSummary.conversationsInRange > 0
          ? conversationSummary.resolvedConversationsInRange /
            conversationSummary.conversationsInRange
          : 0,
      aiCostUsdInRange: messageSummary.aiCostUsdInRange,
      openSupportTickets: supportSummary.openSupportTickets,
      criticalSupportTickets: supportSummary.criticalSupportTickets,
      failedPayments: failedPaymentsCount,
      systemHealth: {
        status: health.status,
      },
    };

    const alerts = this.buildAlerts({
      health,
      failedPayments: failedPaymentsCount,
      criticalSupportTickets: supportSummary.criticalSupportTickets,
      pausedBusinesses: businessCounts.pausedBusinesses,
    });

    return {
      metrics,
      trends: Array.from(trendMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
      recentBusinesses,
      criticalTickets,
      failedPayments,
      alerts,
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
      hasEstimatedMetrics: true,
    };
  }

  private resolvePeriod(query: AdminOverviewQueryDto): {
    start: Date;
    end: Date;
  } {
    const now = new Date();
    const normalized = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    if (normalized.from || normalized.to) {
      return {
        start:
          normalized.from ??
          new Date(now.getFullYear(), now.getMonth(), 1),
        end:
          normalized.to ??
          new Date(now.getFullYear(), now.getMonth() + 1, 1),
      };
    }

    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1),
      end: new Date(now.getFullYear(), now.getMonth() + 1, 1),
    };
  }

  private buildDailyBuckets(start: Date, end: Date): string[] {
    const days: string[] = [];
    const cursor = new Date(start);
    cursor.setHours(0, 0, 0, 0);

    while (cursor < end) {
      days.push(cursor.toISOString().slice(0, 10));
      cursor.setDate(cursor.getDate() + 1);
    }

    return days;
  }

  private async getBusinessCounts(): Promise<{
    totalBusinesses: number;
    activeBusinesses: number;
    pausedBusinesses: number;
    churnedBusinesses: number;
  }> {
    const [totalBusinesses, activeBusinesses, pausedBusinesses, churnedBusinesses] =
      await Promise.all([
        this.businessModel.countDocuments({}),
        this.businessModel.countDocuments({ status: 'active' }),
        this.businessModel.countDocuments({ status: 'paused' }),
        this.businessModel.countDocuments({ status: 'churned' }),
      ]);

    return {
      totalBusinesses,
      activeBusinesses,
      pausedBusinesses,
      churnedBusinesses,
    };
  }

  private async getMrr(): Promise<{ mrr: number }> {
    const result = await this.subscriptionModel
      .aggregate([
        {
          $match: {
            status: { $in: ACTIVE_SUBSCRIPTION_MRR_STATUSES },
          },
        },
        {
          $lookup: {
            from: 'members',
            let: { businessId: '$business' },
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
          $group: {
            _id: null,
            mrr: {
              $sum: {
                $multiply: [
                  {
                    $divide: [
                      {
                        $ifNull: [
                          '$planSnapshot.providerSeatAmountCents',
                          { $ifNull: ['$planSnapshot.baseAmountCents', 5000] },
                        ],
                      },
                      100,
                    ],
                  },
                  { $ifNull: ['$providerSeatStats.count', 0] },
                ],
              },
            },
          },
        },
      ])
      .exec();

    if (result[0]?.mrr != null) {
      return { mrr: Number(result[0].mrr) };
    }

    const fallbackProviders = await this.businessModel
      .aggregate([
        {
          $match: {
            status: { $nin: ['churned', 'suspended'] },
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
          $group: {
            _id: null,
            count: { $sum: { $ifNull: ['$providerSeatStats.count', 0] } },
          },
        },
      ])
      .exec();
    return {
      mrr: Number(fallbackProviders[0]?.count ?? 0) * DEFAULT_PROVIDER_SEAT_USD,
    };
  }

  private async getBookingSummary(start: Date, end: Date): Promise<{
    bookingsInRange: number;
  }> {
    const bookingsInRange = await this.bookingModel.countDocuments({
      startAt: { $gte: start, $lt: end },
    });

    return { bookingsInRange };
  }

  private async getConversationSummary(start: Date, end: Date): Promise<{
    conversationsInRange: number;
    resolvedConversationsInRange: number;
  }> {
    const [conversationsInRange, resolvedConversationsInRange] =
      await Promise.all([
        this.conversationModel.countDocuments({
          updatedAt: { $gte: start, $lt: end },
        }),
        this.conversationModel.countDocuments({
          updatedAt: { $gte: start, $lt: end },
          status: 'resolved',
        }),
      ]);

    return {
      conversationsInRange,
      resolvedConversationsInRange,
    };
  }

  private async getMessageSummary(start: Date, end: Date): Promise<{
    messagesInRange: number;
    aiCostUsdInRange: number;
  }> {
    const result = await this.messageModel
      .aggregate([
        {
          $match: {
            createdAt: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: null,
            messagesInRange: { $sum: 1 },
            aiCostUsdInRange: {
              $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
            },
          },
        },
      ])
      .exec();

    return {
      messagesInRange: Number(result[0]?.messagesInRange ?? 0),
      aiCostUsdInRange: Number(result[0]?.aiCostUsdInRange ?? 0),
    };
  }

  private async getSupportSummary(): Promise<{
    openSupportTickets: number;
    criticalSupportTickets: number;
  }> {
    const [openSupportTickets, criticalSupportTickets] = await Promise.all([
      this.supportTicketModel.countDocuments({
        status: { $in: ['open', 'reviewing'] },
      }),
      this.supportTicketModel.countDocuments({
        status: { $in: ['open', 'reviewing'] },
        severity: 'critical',
      }),
    ]);

    return { openSupportTickets, criticalSupportTickets };
  }

  private async getRevenueTrend(start: Date, end: Date): Promise<
    Array<{ date: string; value: number }>
  > {
    const rows = await this.paymentModel
      .aggregate([
        {
          $match: {
            status: 'succeeded',
            createdAt: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            value: { $sum: '$amount' },
          },
        },
      ])
      .exec();

    return rows.map((row: any) => ({ date: row._id, value: Number(row.value ?? 0) }));
  }

  private async getBookingsTrend(start: Date, end: Date): Promise<
    Array<{ date: string; value: number }>
  > {
    const rows = await this.bookingModel
      .aggregate([
        {
          $match: {
            startAt: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$startAt' } },
            value: { $sum: 1 },
          },
        },
      ])
      .exec();

    return rows.map((row: any) => ({ date: row._id, value: Number(row.value ?? 0) }));
  }

  private async getConversationsTrend(start: Date, end: Date): Promise<
    Array<{ date: string; value: number }>
  > {
    const rows = await this.conversationModel
      .aggregate([
        {
          $match: {
            updatedAt: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$updatedAt' } },
            value: { $sum: 1 },
          },
        },
      ])
      .exec();

    return rows.map((row: any) => ({ date: row._id, value: Number(row.value ?? 0) }));
  }

  private async getMessagesTrend(start: Date, end: Date): Promise<
    Array<{ date: string; value: number }>
  > {
    const rows = await this.messageModel
      .aggregate([
        {
          $match: {
            createdAt: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            value: { $sum: 1 },
          },
        },
      ])
      .exec();

    return rows.map((row: any) => ({ date: row._id, value: Number(row.value ?? 0) }));
  }

  private async getAiCostTrend(start: Date, end: Date): Promise<
    Array<{ date: string; value: number }>
  > {
    const rows = await this.messageModel
      .aggregate([
        {
          $match: {
            createdAt: { $gte: start, $lt: end },
            'aiUsage.estimatedCostUsd': { $exists: true },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            value: { $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] } },
          },
        },
      ])
      .exec();

    return rows.map((row: any) => ({ date: row._id, value: Number(row.value ?? 0) }));
  }

  private async getRecentBusinesses(limit: number): Promise<
    Array<{
      id: string;
      name: string;
      status: string;
      miraStatus?: string | null;
      ownerName: string;
      createdAt: string;
    }>
  > {
    const rows = await this.businessModel
      .find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .populate('owner', 'name')
      .lean()
      .exec();

    return rows.map((row: any) => ({
      id: String(row._id),
      name: row.name,
      status: row.status,
      miraStatus: row.miraStatus ?? null,
      ownerName: row.owner?.name ?? 'Unknown owner',
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  }

  private async getCriticalTickets(limit: number): Promise<
    Array<{
      id: string;
      title: string;
      businessId: string;
      businessName: string;
      severity: string;
      status: string;
      createdAt: string;
    }>
  > {
    const rows = await this.supportTicketModel
      .find({
        severity: 'critical',
        status: { $in: ['open', 'reviewing'] },
      })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .populate('business', 'name')
      .lean()
      .exec();

    return rows.map((row: any) => ({
      id: String(row._id),
      title: row.title,
      businessId: row.business?._id ? String(row.business._id) : '',
      businessName: row.business?.name ?? 'Unknown business',
      severity: row.severity,
      status: row.status,
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  }

  private async getFailedPayments(
    limit: number,
    start: Date,
    end: Date,
  ): Promise<
    Array<{
      id: string;
      businessId: string;
      businessName: string;
      customerId?: string | null;
      customerName?: string | null;
      amount: number;
      currency: string;
      status: string;
      createdAt: string;
    }>
  > {
    const rows = await this.paymentModel
      .find({
        status: 'failed',
        createdAt: { $gte: start, $lt: end },
      })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .populate('business', 'name')
      .populate('customer', 'name')
      .lean()
      .exec();

    return rows.map((row: any) => ({
      id: String(row._id),
      businessId: row.business?._id ? String(row.business._id) : '',
      businessName: row.business?.name ?? 'Unknown business',
      customerId: row.customer?._id ? String(row.customer._id) : null,
      customerName: row.customer?.name ?? null,
      amount: Number(row.amount ?? 0),
      currency: row.currency ?? 'USD',
      status: row.status,
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  }

  private mergeTrend(
    trendMap: Map<
      string,
      {
        date: string;
        revenue: number;
        bookings: number;
        conversations: number;
        messages: number;
        aiCostUsd: number;
      }
    >,
    rows: Array<{ date: string; value: number }>,
    field: 'revenue' | 'bookings' | 'conversations' | 'messages' | 'aiCostUsd',
  ): void {
    for (const row of rows) {
      const bucket = trendMap.get(row.date);
      if (!bucket) {
        continue;
      }
      bucket[field] = row.value;
    }
  }

  private buildAlerts(input: {
    health: AdminHealthSummaryResponse;
    failedPayments: number;
    criticalSupportTickets: number;
    pausedBusinesses: number;
  }): Array<{
    type: 'system' | 'billing' | 'support' | 'operations';
    severity: 'info' | 'warning' | 'critical';
    title: string;
    message: string;
  }> {
    const alerts: Array<{
      type: 'system' | 'billing' | 'support' | 'operations';
      severity: 'info' | 'warning' | 'critical';
      title: string;
      message: string;
    }> = [];

    if (input.health.status === 'down' || input.health.status === 'degraded') {
      alerts.push({
        type: 'system',
        severity: input.health.status === 'down' ? 'critical' : 'warning',
        title: 'System health requires attention',
        message: `Platform health is currently ${input.health.status}. Review /admin/health for service-level details.`,
      });
    }

    if (input.failedPayments > 0) {
      alerts.push({
        type: 'billing',
        severity: input.failedPayments >= 5 ? 'critical' : 'warning',
        title: 'Failed payments detected',
        message: `${input.failedPayments} failed payment(s) occurred in the selected period.`,
      });
    }

    if (input.criticalSupportTickets > 0) {
      alerts.push({
        type: 'support',
        severity: 'critical',
        title: 'Critical support tickets are open',
        message: `${input.criticalSupportTickets} critical support ticket(s) need review.`,
      });
    }

    if (input.pausedBusinesses > 0) {
      alerts.push({
        type: 'operations',
        severity: 'info',
        title: 'Paused businesses present',
        message: `${input.pausedBusinesses} business(es) are currently paused.`,
      });
    }

    return alerts;
  }
}
