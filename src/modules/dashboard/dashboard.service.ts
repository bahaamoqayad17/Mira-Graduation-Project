import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { Payment, PaymentDocument } from '../payments/schemas/payment.schema';
import {
  Conversation,
  ConversationDocument,
} from '../conversations/schemas/conversation.schema';
import { Message, MessageDocument } from '../messages/schemas/message.schema';
import {
  DashboardOverviewResponseDto,
  DashboardRecentActivityDto,
  DashboardUpcomingTodayItemDto,
} from './dto/dashboard-overview-response.dto';
import { DashboardOverviewQueryDto } from './dto/dashboard-overview-query.dto';
import { DashboardAuditLogsQueryDto } from './dto/dashboard-audit-logs-query.dto';
import {
  DashboardAuditLogItemDto,
  DashboardAuditLogsResponseDto,
} from './dto/dashboard-audit-logs-response.dto';
import {
  AuditLogListItem,
  AuditLogsService,
} from 'src/shared/services/audit-logs.service';

type DateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getOverview(
    businessId: Types.ObjectId,
    query: DashboardOverviewQueryDto,
  ): Promise<DashboardOverviewResponseDto> {
    const timezone = this.resolveTimezone(query.timezone);
    const now = new Date();
    const today = this.getDayRange(now, timezone);
    const yesterday = this.getDayRange(
      new Date(today.start.getTime() - 1),
      timezone,
    );
    const lastWeekSameDayStart = new Date(today.start.getTime() - 7 * 86400000);
    const lastWeekSameDayEnd = new Date(today.end.getTime() - 7 * 86400000);
    const week = this.getWeekRange(now, timezone);
    const activityLimit = query.limit ?? 10;
    const upcomingLimit = query.upcomingLimit ?? 6;

    const [
      todaysBookingsCount,
      activeConversationsCount,
      pendingConfirmationsCount,
      todaysRevenue,
      yesterdayBookingsCount,
      lastWeekSameDayRevenue,
      upcomingToday,
      recentActivity,
      appointmentsThisWeek,
      messagesHandledThisWeek,
      aiResolutionRateThisWeek,
      revenueThisWeek,
    ] = await Promise.all([
      this.bookingModel.countDocuments({
        business: businessId,
        startAt: { $gte: today.start, $lt: today.end },
        status: { $ne: 'cancelled' },
      }),
      this.conversationModel.countDocuments({
        business: businessId,
        status: 'active',
      }),
      this.bookingModel.countDocuments({
        business: businessId,
        startAt: { $gte: today.start, $lt: today.end },
        status: 'pending',
      }),
      this.sumSucceededPayments(businessId, today.start, today.end),
      this.bookingModel.countDocuments({
        business: businessId,
        startAt: { $gte: yesterday.start, $lt: yesterday.end },
        status: { $ne: 'cancelled' },
      }),
      this.sumSucceededPayments(
        businessId,
        lastWeekSameDayStart,
        lastWeekSameDayEnd,
      ),
      this.getUpcomingToday(businessId, today.end, upcomingLimit, now),
      this.getRecentActivity(businessId, week.start, activityLimit),
      this.bookingModel.countDocuments({
        business: businessId,
        startAt: { $gte: week.start, $lt: week.end },
        status: { $ne: 'cancelled' },
      }),
      this.messageModel.countDocuments({
        business: businessId,
        createdAt: { $gte: week.start, $lt: week.end },
        direction: 'outbound',
      }),
      this.computeAiResolutionRateThisWeek(businessId, week.start, week.end),
      this.sumSucceededPayments(businessId, week.start, week.end),
    ]);

    return {
      stats: {
        todaysBookingsCount,
        activeConversationsCount,
        pendingConfirmationsCount,
        todaysRevenue,
        todaysBookingsDeltaVsYesterday: this.computeDelta(
          todaysBookingsCount,
          yesterdayBookingsCount,
        ),
        todaysRevenueDeltaVsLastWeek: this.computeDelta(
          todaysRevenue,
          lastWeekSameDayRevenue,
        ),
      },
      recentActivity,
      upcomingToday,
      weekSummary: {
        appointmentsThisWeek,
        messagesHandledThisWeek,
        aiResolutionRateThisWeek,
        revenueThisWeek,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  async getAuditLogs(
    businessId: Types.ObjectId,
    query: DashboardAuditLogsQueryDto,
  ): Promise<DashboardAuditLogsResponseDto> {
    const result = await this.auditLogsService.findByBusiness({
      business: businessId,
      limit: query.limit,
      before: query.before ? new Date(query.before) : undefined,
      action: query.action,
      resource: query.resource,
      outcome: query.outcome,
      actorType: query.actorType,
      source: query.source,
    });

    return {
      items: result.items.map((item) => this.mapAuditLogItem(item)),
      hasMore: result.hasMore,
      nextCursor: result.nextCursor,
    };
  }

  private resolveTimezone(timezone?: string): string {
    const tz = timezone?.trim() || 'UTC';
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date());
      return tz;
    } catch {
      return 'UTC';
    }
  }

  private getDatePartsInTimezone(date: Date, timezone: string): DateParts {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const pick = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value ?? '0');

    return {
      year: pick('year'),
      month: pick('month'),
      day: pick('day'),
      hour: pick('hour'),
      minute: pick('minute'),
      second: pick('second'),
    };
  }

  private getTimezoneOffsetMs(date: Date, timezone: string): number {
    const p = this.getDatePartsInTimezone(date, timezone);
    const asUtc = Date.UTC(
      p.year,
      p.month - 1,
      p.day,
      p.hour,
      p.minute,
      p.second,
    );
    return asUtc - date.getTime();
  }

  private zonedTimeToUtc(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number,
    timezone: string,
  ): Date {
    const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
    const offset = this.getTimezoneOffsetMs(new Date(utcGuess), timezone);
    return new Date(utcGuess - offset);
  }

  private getDayRange(
    date: Date,
    timezone: string,
  ): { start: Date; end: Date } {
    const p = this.getDatePartsInTimezone(date, timezone);
    const start = this.zonedTimeToUtc(
      p.year,
      p.month,
      p.day,
      0,
      0,
      0,
      timezone,
    );
    const end = this.zonedTimeToUtc(
      p.year,
      p.month,
      p.day + 1,
      0,
      0,
      0,
      timezone,
    );
    return { start, end };
  }

  private getWeekRange(
    date: Date,
    timezone: string,
  ): {
    start: Date;
    end: Date;
  } {
    const p = this.getDatePartsInTimezone(date, timezone);
    const weekdayLabel = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
    }).format(date);
    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const dayIndex = weekdayMap[weekdayLabel] ?? 0;

    const start = this.zonedTimeToUtc(
      p.year,
      p.month,
      p.day - dayIndex,
      0,
      0,
      0,
      timezone,
    );
    const end = this.zonedTimeToUtc(
      p.year,
      p.month,
      p.day - dayIndex + 7,
      0,
      0,
      0,
      timezone,
    );
    return { start, end };
  }

  private async sumSucceededPayments(
    businessId: Types.ObjectId,
    start: Date,
    end: Date,
  ): Promise<number> {
    const result = await this.paymentModel.aggregate([
      {
        $match: {
          business: businessId,
          status: 'succeeded',
          createdAt: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
        },
      },
    ]);

    return Number(result[0]?.total || 0);
  }

  private computeDelta(current: number, previous: number): number {
    if (previous === 0) {
      return current === 0 ? 0 : 1;
    }
    return (current - previous) / previous;
  }

  private async computeAiResolutionRateThisWeek(
    businessId: Types.ObjectId,
    weekStart: Date,
    weekEnd: Date,
  ): Promise<number> {
    const [resolvedCount, totalCount] = await Promise.all([
      this.conversationModel.countDocuments({
        business: businessId,
        updatedAt: { $gte: weekStart, $lt: weekEnd },
        status: 'resolved',
      }),
      this.conversationModel.countDocuments({
        business: businessId,
        updatedAt: { $gte: weekStart, $lt: weekEnd },
      }),
    ]);

    if (!totalCount) return 0;
    return resolvedCount / totalCount;
  }

  private async getUpcomingToday(
    businessId: Types.ObjectId,
    endOfToday: Date,
    limit: number,
    now: Date,
  ): Promise<DashboardUpcomingTodayItemDto[]> {
    const rows = await this.bookingModel
      .find({
        business: businessId,
        startAt: { $gte: now, $lt: endOfToday },
        status: { $in: ['pending', 'confirmed'] },
      })
      .sort({ startAt: 1 })
      .limit(limit)
      .populate('customer', 'name')
      .populate('service', 'name')
      .populate({
        path: 'provider',
        select: 'providerDisplayName user',
        populate: { path: 'user', select: 'name' },
      })
      .lean()
      .exec();

    return rows.map((row: any) => ({
      bookingId: row._id.toString(),
      customerName: row.customer?.name || 'Customer',
      serviceName: row.service?.name || 'Service',
      startAt: new Date(row.startAt).toISOString(),
      durationMins: Number(row.durationMins || 0),
      providerName:
        row.provider?.providerDisplayName || row.provider?.user?.name || undefined,
      status: row.status || undefined,
      amount: typeof row.amount === 'number' ? row.amount : undefined,
    }));
  }

  private async getRecentActivity(
    businessId: Types.ObjectId,
    from: Date,
    limit: number,
  ): Promise<DashboardRecentActivityDto[]> {
    const queryLimit = Math.max(limit * 2, 20);

    const [recentBookings, recentPayments, recentConversations] =
      await Promise.all([
        this.bookingModel
          .find({
            business: businessId,
            updatedAt: { $gte: from },
            status: { $in: ['pending', 'confirmed', 'in_progress', 'completed'] },
          })
          .sort({ updatedAt: -1 })
          .limit(queryLimit)
          .populate('customer', 'name')
          .lean()
          .exec(),
        this.paymentModel
          .find({
            business: businessId,
            createdAt: { $gte: from },
            status: { $in: ['succeeded', 'failed'] },
          })
          .sort({ createdAt: -1 })
          .limit(queryLimit)
          .populate('customer', 'name')
          .lean()
          .exec(),
        this.conversationModel
          .find({
            business: businessId,
            lastMessageAt: { $exists: true, $ne: null, $gte: from },
          })
          .sort({ lastMessageAt: -1 })
          .limit(queryLimit)
          .populate('customer', 'name')
          .lean()
          .exec(),
      ]);

    const bookingEvents: DashboardRecentActivityDto[] = (
      recentBookings as any[]
    ).map((row) => {
      const customerName = row.customer?.name || 'Customer';
      const customerId = row.customer?._id?.toString() || '';
      const occurredAt = new Date(row.updatedAt || row.createdAt).toISOString();

      if (row.status === 'confirmed') {
        return {
          id: `booking:${row._id.toString()}`,
          occurredAt,
          customer: { id: customerId, name: customerName },
          type: 'booking_confirmed',
          status: 'success',
          label: `${customerName} booking confirmed`,
          entityType: 'booking',
          entityId: row._id.toString(),
        };
      }
      if (row.status === 'pending') {
        return {
          id: `booking:${row._id.toString()}`,
          occurredAt,
          customer: { id: customerId, name: customerName },
          type: 'booking_reschedule_requested',
          status: 'pending',
          label: `${customerName} booking needs confirmation`,
          entityType: 'booking',
          entityId: row._id.toString(),
        };
      }
      if (row.status === 'in_progress') {
        return {
          id: `booking:${row._id.toString()}`,
          occurredAt,
          customer: { id: customerId, name: customerName },
          type: 'appointment_in_progress',
          status: 'info',
          label: `${customerName} appointment started`,
          entityType: 'booking',
          entityId: row._id.toString(),
        };
      }
      return {
        id: `booking:${row._id.toString()}`,
        occurredAt,
        customer: { id: customerId, name: customerName },
        type: 'appointment_completed',
        status: 'success',
        label: `${customerName} appointment completed`,
        entityType: 'booking',
        entityId: row._id.toString(),
      };
    });

    const paymentEvents: DashboardRecentActivityDto[] = (
      recentPayments as any[]
    ).map((row) => {
      const customerName = row.customer?.name || 'Customer';
      const customerId = row.customer?._id?.toString() || '';
      const ok = row.status === 'succeeded';
      return {
        id: `payment:${row._id.toString()}`,
        occurredAt: new Date(row.createdAt).toISOString(),
        customer: { id: customerId, name: customerName },
        type: 'payment_received',
        status: ok ? 'success' : 'failed',
        label: ok
          ? `Payment received from ${customerName}`
          : `Payment failed for ${customerName}`,
        entityType: 'payment',
        entityId: row._id.toString(),
      };
    });

    const inquiryEvents: DashboardRecentActivityDto[] = (
      recentConversations as any[]
    ).map((row) => {
      const customerName = row.customer?.name || 'Customer';
      const customerId = row.customer?._id?.toString() || '';
      const occurredAt = new Date(
        row.lastMessageAt || row.updatedAt,
      ).toISOString();
      return {
        id: `conversation:${row._id.toString()}`,
        occurredAt,
        customer: { id: customerId, name: customerName },
        type: 'booking_inquiry',
        status: 'info',
        label: `${customerName} sent a new inquiry`,
        entityType: 'conversation',
        entityId: row._id.toString(),
      };
    });

    return [...bookingEvents, ...paymentEvents, ...inquiryEvents]
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
      .slice(0, limit);
  }

  private mapAuditLogItem(row: AuditLogListItem): DashboardAuditLogItemDto {
    return {
      id: row._id.toString(),
      occurredAt: new Date(row.createdAt || new Date()).toISOString(),
      userId: row.user?.toString(),
      actorType: row.actorType || 'system',
      action: row.action || '',
      resource: row.resource || '',
      resourceId: row.resourceId || '',
      outcome: row.outcome || 'success',
      source: row.source,
      correlationId: row.correlationId,
      metadata: row.metadata,
    };
  }
}
