import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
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
import { Payment, PaymentDocument } from '../../payments/schemas/payment.schema';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminRevenueBusinessesQueryDto,
  AdminRevenueBusinessesResponseDto,
  AdminRevenueChurnResponseDto,
  AdminRevenueListQueryDto,
  AdminRevenueMrrResponseDto,
  AdminRevenueQueryDto,
  AdminRevenueSummaryResponseDto,
  AdminRevenueTrialsResponseDto,
  AdminRevenueUsageRevenueResponseDto,
} from './dto';

const DEFAULT_PROVIDER_SEAT_USD = 50;
const DEFAULT_CONFIRMED_BOOKING_USAGE_USD = 0.75;

const ACTIVE_REVENUE_SUBSCRIPTION_STATUSES = [
  'paid',
  'active',
  'trialing',
  'unpaid',
  'past_due',
  'paused',
];

const PAID_REVENUE_SUBSCRIPTION_STATUSES = [
  'paid',
  'active',
  'unpaid',
  'past_due',
  'paused',
];

const CHURNED_SUBSCRIPTION_STATUSES = ['canceled', 'expired', 'failed'];
const AT_RISK_SUBSCRIPTION_STATUSES = ['unpaid', 'past_due', 'paused'];

@Injectable()
export class AdminRevenueService {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
  ) {}

  async getSummary(
    query: AdminRevenueQueryDto,
  ): Promise<AdminRevenueSummaryResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const [subscriptionRows, usageRevenue, churnSummary, trialSummary] =
      await Promise.all([
        this.getSubscriptionRows(query),
        this.computeUsageRevenue(query, start, end),
        this.computeChurnSummary(query, start, end),
        this.computeTrialSummary(query, start, end),
      ]);

    const latestSubscriptionRows = Array.from(
      this.buildLatestSubscriptionMap(subscriptionRows).values(),
    );
    const activeSubscriptions = latestSubscriptionRows.filter((row) =>
      this.isActiveRevenueStatus(row.status),
    );
    const mrr = activeSubscriptions.reduce(
      (sum, row) => sum + this.resolveBaseAmountUsd(row),
      0,
    );
    const revenueBusinesses = activeSubscriptions.length;
    const billableProviders = activeSubscriptions.reduce(
      (sum, row) => sum + Number(row.billableProvidersCount ?? 0),
      0,
    );
    const baseSubscriptionRevenueUsd = mrr;
    const totalEstimatedRevenueUsd =
      baseSubscriptionRevenueUsd + usageRevenue.estimatedUsageRevenueUsd;
    const averageRevenuePerBusinessUsd =
      revenueBusinesses > 0 ? totalEstimatedRevenueUsd / revenueBusinesses : 0;
    const averageRevenuePerProviderUsd =
      billableProviders > 0 ? totalEstimatedRevenueUsd / billableProviders : 0;
    const newMrrUsd = subscriptionRows
      .filter(
        (row) =>
          row.createdAt &&
          row.createdAt >= start &&
          row.createdAt < end &&
          this.isPaidRevenueStatus(row.status),
      )
      .reduce((sum, row) => sum + this.resolveBaseAmountUsd(row), 0);

    const expansionMrrUsd = 0;
    const churnedMrrUsd = churnSummary.churnedMrrUsd;
    const netNewMrrUsd = newMrrUsd + expansionMrrUsd - churnedMrrUsd;

    return {
      metrics: {
        mrr,
        arr: mrr * 12,
        activeSubscriptions: revenueBusinesses,
        revenueBusinesses,
        billableProviders,
        averageRevenuePerBusinessUsd,
        averageRevenuePerProviderUsd,
        baseSubscriptionRevenueUsd,
        usageRevenueUsd: usageRevenue.estimatedUsageRevenueUsd,
        totalEstimatedRevenueUsd,
        newMrrUsd,
        expansionMrrUsd,
        churnedMrrUsd,
        netNewMrrUsd,
        churnRate: churnSummary.churnRate,
        trialToPaidConversionRateEstimate:
          trialSummary.trialToPaidConversionRateEstimate,
      },
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
      hasEstimatedMetrics: true,
    };
  }

  async getMrr(query: AdminRevenueQueryDto): Promise<AdminRevenueMrrResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const subscriptionRows = await this.getSubscriptionRows(query);
    const latestSubscriptionRows = Array.from(
      this.buildLatestSubscriptionMap(subscriptionRows).values(),
    );
    const monthBuckets = this.buildMonthBuckets(start, end);

    const currentMrr = latestSubscriptionRows
      .filter((row) => this.isActiveRevenueStatus(row.status))
      .reduce((sum, row) => sum + this.resolveBaseAmountUsd(row), 0);

    const trends = monthBuckets.map((monthStart) => {
      const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
      const monthRows = subscriptionRows.filter((row) => {
        const effectiveCreatedAt = row.createdAt ?? row.updatedAt ?? null;
        return effectiveCreatedAt ? effectiveCreatedAt < monthEnd : true;
      });

      const activeRows = monthRows.filter((row) => {
        const canceledAt = row.canceledAt ?? null;
        const churnedBeforeEnd =
          canceledAt && canceledAt < monthEnd && this.isChurnedStatus(row.status);
        return this.isActiveRevenueStatus(row.status) && !churnedBeforeEnd;
      });

      const mrr = activeRows.reduce(
        (sum, row) => sum + this.resolveBaseAmountUsd(row),
        0,
      );
      const newMrrUsd = subscriptionRows
        .filter(
          (row) =>
            row.createdAt &&
            row.createdAt >= monthStart &&
            row.createdAt < monthEnd &&
            this.isPaidRevenueStatus(row.status),
        )
        .reduce((sum, row) => sum + this.resolveBaseAmountUsd(row), 0);
      const churnedMrrUsd = subscriptionRows
        .filter(
          (row) =>
            row.canceledAt &&
            row.canceledAt >= monthStart &&
            row.canceledAt < monthEnd &&
            this.isChurnedStatus(row.status),
        )
        .reduce((sum, row) => sum + this.resolveBaseAmountUsd(row), 0);

      return {
        month: monthStart.toISOString().slice(0, 10),
        mrr,
        arr: mrr * 12,
        activeSubscriptions: activeRows.length,
        newMrrUsd,
        expansionMrrUsd: 0,
        churnedMrrUsd,
        netNewMrrUsd: newMrrUsd - churnedMrrUsd,
      };
    });

    return {
      currentMrr,
      currentArr: currentMrr * 12,
      activeSubscriptions: latestSubscriptionRows.filter((row) =>
        this.isActiveRevenueStatus(row.status),
      ).length,
      trends,
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
    };
  }

  async getUsageRevenue(
    query: AdminRevenueQueryDto,
  ): Promise<AdminRevenueUsageRevenueResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const usageRevenue = await this.computeUsageRevenue(query, start, end);

    return {
      confirmedBookings: usageRevenue.confirmedBookings,
      averageUsageAmountPerConfirmedBookingUsd:
        usageRevenue.averageUsageAmountPerConfirmedBookingUsd,
      estimatedUsageRevenueUsd: usageRevenue.estimatedUsageRevenueUsd,
      averageUsageRevenuePerRevenueBusinessUsd:
        usageRevenue.averageUsageRevenuePerRevenueBusinessUsd,
      trends: usageRevenue.trends,
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
      hasEstimatedMetrics: true,
    };
  }

  async getBusinesses(
    query: AdminRevenueBusinessesQueryDto,
  ): Promise<AdminRevenueBusinessesResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortBy = query.sortBy ?? 'estimatedTotalRevenueUsd';

    const businessMatch: Record<string, unknown> = {};
    if (query.businessId) {
      businessMatch._id = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }

    const search = query.search?.trim();
    if (search) {
      const regex = new RegExp(this.escapeRegex(search), 'i');
      businessMatch.$or = [{ name: regex }, { email: regex }, { mobile_number: regex }];
    }

    const businesses = await this.businessModel.find(businessMatch).lean().exec();
    const businessIds = businesses.map((business) => business._id);
    const [subscriptions, bookingRows, paymentRows, providerCountMap] = await Promise.all([
      this.subscriptionModel
        .find({ business: { $in: businessIds } })
        .sort({ createdAt: -1, _id: -1 })
        .lean()
        .exec(),
      this.bookingModel
        .aggregate([
          {
            $match: {
              business: { $in: businessIds },
              status: { $in: ['confirmed', 'completed'] },
              startAt: { $gte: start, $lt: end },
            },
          },
          {
            $group: {
              _id: '$business',
              confirmedBookings: { $sum: 1 },
            },
          },
        ])
        .exec(),
      this.paymentModel
        .aggregate([
          {
            $match: {
              business: { $in: businessIds },
              status: 'succeeded',
              createdAt: { $gte: start, $lt: end },
            },
          },
          {
            $group: {
              _id: '$business',
              collectedPaymentsUsd: { $sum: '$amount' },
            },
          },
        ])
        .exec(),
      this.getBillableProviderCountMap(businessIds),
    ]);

    const latestSubscriptionMap = this.buildLatestSubscriptionMap(
      (subscriptions as any[]).map((subscription) => ({
        ...subscription,
        billableProvidersCount:
          providerCountMap.get(String(subscription.business)) ?? 0,
      })),
    );
    const bookingMap = new Map(
      (bookingRows as any[]).map((row) => [String(row._id), Number(row.confirmedBookings ?? 0)]),
    );
    const paymentMap = new Map(
      (paymentRows as any[]).map((row) => [String(row._id), Number(row.collectedPaymentsUsd ?? 0)]),
    );

    const items = businesses
      .map((business: any) => {
        const subscription = latestSubscriptionMap.get(String(business._id)) ?? null;
        if (
          query.subscriptionStatus &&
          (subscription?.status ?? null) !== query.subscriptionStatus
        ) {
          return null;
        }

        const confirmedBookings = bookingMap.get(String(business._id)) ?? 0;
        const mrr = this.resolveBaseAmountUsd(subscription);
        const usageAmountPerConfirmedBookingUsd =
          this.resolveUsageAmountUsd(subscription);
        const billableProvidersCount =
          providerCountMap.get(String(business._id)) ?? 0;
        const providerSeatAmountUsd =
          this.resolveProviderSeatAmountUsd(subscription);
        const estimatedUsageRevenueUsd =
          confirmedBookings * usageAmountPerConfirmedBookingUsd;
        const estimatedTotalRevenueUsd = mrr + estimatedUsageRevenueUsd;

        return {
          id: String(business._id),
          name: business.name,
          status: business.status,
          billableProvidersCount,
          mrr,
          subscription: {
            id: subscription?._id ? String(subscription._id) : null,
            status: subscription?.status ?? null,
            mrr,
            usageAmountPerConfirmedBookingUsd,
            billableProvidersCount,
            providerSeatAmountUsd,
            currentPeriodStart: this.toIsoOrNull(subscription?.currentPeriodStart),
            currentPeriodEnd: this.toIsoOrNull(subscription?.currentPeriodEnd),
          },
          confirmedBookings,
          collectedPaymentsUsd: paymentMap.get(String(business._id)) ?? 0,
          estimatedUsageRevenueUsd,
          estimatedTotalRevenueUsd,
          createdAt: this.toIsoOrNull(business.createdAt),
        };
      })
      .filter(Boolean) as Array<any>;

    items.sort((left, right) => {
      const result = this.compareValues(left[sortBy], right[sortBy], sortDirection);
      if (result !== 0) {
        return result;
      }
      return left.name.localeCompare(right.name);
    });

    const paged = items.slice(skip, skip + limit);

    return {
      data: paged.map(({ mrr: _mrr, ...rest }) => rest),
      pagination: buildAdminPagination({ page, limit }, items.length, paged.length),
    };
  }

  async getChurn(
    query: AdminRevenueListQueryDto,
  ): Promise<AdminRevenueChurnResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortBy = query.sortBy ?? 'createdAt';

    const [subscriptionRows, businesses] = await Promise.all([
      this.getSubscriptionRows(query),
      this.businessModel.find({}).select('_id name status').lean().exec(),
    ]);
    const businessMap = new Map(
      businesses.map((business: any) => [String(business._id), business]),
    );
    const latestSubscriptionRows = Array.from(
      this.buildLatestSubscriptionMap(subscriptionRows).values(),
    );

    const churnedRows = subscriptionRows.filter(
      (row) =>
        this.isChurnedStatus(row.status) &&
        row.canceledAt &&
        row.canceledAt >= start &&
        row.canceledAt < end,
    );
    const atRiskRows = latestSubscriptionRows.filter((row) =>
      AT_RISK_SUBSCRIPTION_STATUSES.includes(row.status),
    );

    const items = [
      ...churnedRows.map((row) => {
        const business = businessMap.get(String(row.business));
        return {
          businessId: String(row.business),
          businessName: business?.name ?? 'Unknown business',
          subscriptionId: String(row._id),
          status: row.status,
          mrr: this.resolveBaseAmountUsd(row),
          churnType: 'churned' as const,
          churnedAt: this.toIsoOrNull(row.canceledAt),
          currentPeriodEnd: this.toIsoOrNull(row.currentPeriodEnd),
          createdAt: row.canceledAt ?? row.updatedAt ?? row.createdAt ?? null,
          name: business?.name ?? 'Unknown business',
        };
      }),
      ...atRiskRows.map((row) => {
        const business = businessMap.get(String(row.business));
        return {
          businessId: String(row.business),
          businessName: business?.name ?? 'Unknown business',
          subscriptionId: String(row._id),
          status: row.status,
          mrr: this.resolveBaseAmountUsd(row),
          churnType: 'at_risk' as const,
          churnedAt: null,
          currentPeriodEnd: this.toIsoOrNull(row.currentPeriodEnd),
          createdAt: row.updatedAt ?? row.createdAt ?? null,
          name: business?.name ?? 'Unknown business',
        };
      }),
    ].filter((row) =>
      query.search
        ? row.businessName.match(new RegExp(this.escapeRegex(query.search.trim()), 'i'))
        : true,
    );

    items.sort((left, right) => {
      const result = this.compareValues(left[sortBy], right[sortBy], sortDirection);
      if (result !== 0) {
        return result;
      }
      return left.businessName.localeCompare(right.businessName);
    });

    const paged = items.slice(skip, skip + limit);
    const trends = this.buildMonthBuckets(start, end).map((monthStart) => {
      const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
      const monthChurnedRows = churnedRows.filter(
        (row) => row.canceledAt && row.canceledAt >= monthStart && row.canceledAt < monthEnd,
      );

      return {
        month: monthStart.toISOString().slice(0, 10),
        churnedBusinesses: monthChurnedRows.length,
        churnedMrrUsd: monthChurnedRows.reduce(
          (sum, row) => sum + this.resolveBaseAmountUsd(row),
          0,
        ),
      };
    });

    const churnedMrrUsd = churnedRows.reduce(
      (sum, row) => sum + this.resolveBaseAmountUsd(row),
      0,
    );
    const atRiskMrrUsd = atRiskRows.reduce(
      (sum, row) => sum + this.resolveBaseAmountUsd(row),
      0,
    );
    const activeSubscriptionCount = latestSubscriptionRows.filter((row) =>
      this.isActiveRevenueStatus(row.status),
    ).length;
    const churnRate =
      activeSubscriptionCount > 0 ? churnedRows.length / activeSubscriptionCount : 0;

    return {
      churnedBusinesses: new Set(churnedRows.map((row) => String(row.business))).size,
      churnedSubscriptions: churnedRows.length,
      churnedMrrUsd,
      atRiskSubscriptions: atRiskRows.length,
      atRiskMrrUsd,
      churnRate,
      trends,
      data: paged.map(({ createdAt: _createdAt, name: _name, ...rest }) => rest),
      pagination: buildAdminPagination({ page, limit }, items.length, paged.length),
    };
  }

  async getTrials(
    query: AdminRevenueListQueryDto,
  ): Promise<AdminRevenueTrialsResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortBy = query.sortBy ?? 'createdAt';

    const [subscriptionRows, businesses] = await Promise.all([
      this.getSubscriptionRows(query),
      this.businessModel.find({}).select('_id name').lean().exec(),
    ]);
    const businessMap = new Map(
      businesses.map((business: any) => [String(business._id), business]),
    );
    const latestSubscriptionRows = Array.from(
      this.buildLatestSubscriptionMap(subscriptionRows).values(),
    );

    const trialRows = latestSubscriptionRows.filter((row) => row.status === 'trialing');
    const now = new Date();
    const overdueTrials = trialRows.filter(
      (row) => row.currentPeriodEnd && row.currentPeriodEnd < now,
    );
    const averageTrialAgeDays =
      trialRows.length > 0
        ? trialRows.reduce((sum, row) => {
            const createdAt = row.createdAt ?? now;
            const diffMs = now.getTime() - createdAt.getTime();
            return sum + Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
          }, 0) / trialRows.length
        : 0;

    const trialPoolCreatedInRange = latestSubscriptionRows.filter(
      (row) => row.createdAt && row.createdAt >= start && row.createdAt < end,
    );
    const convertedBusinessesEstimate = trialPoolCreatedInRange.filter((row) =>
      this.isPaidRevenueStatus(row.status),
    ).length;
    const trialToPaidConversionRateEstimate =
      trialPoolCreatedInRange.length > 0
        ? convertedBusinessesEstimate / trialPoolCreatedInRange.length
        : 0;

    const items = trialRows
      .map((row) => {
        const business = businessMap.get(String(row.business));
        const createdAt = row.createdAt ?? now;
        const diffMs = now.getTime() - createdAt.getTime();
        return {
          businessId: String(row.business),
          businessName: business?.name ?? 'Unknown business',
          subscriptionId: String(row._id),
          status: row.status,
          ageDays: Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24))),
          currentPeriodStart: this.toIsoOrNull(row.currentPeriodStart),
          currentPeriodEnd: this.toIsoOrNull(row.currentPeriodEnd),
          createdAt: this.toIsoOrNull(row.createdAt),
          mrr: this.resolveBaseAmountUsd(row),
          name: business?.name ?? 'Unknown business',
        };
      })
      .filter((row) =>
        query.search
          ? row.businessName.match(new RegExp(this.escapeRegex(query.search.trim()), 'i'))
          : true,
      );

    items.sort((left, right) => {
      const result = this.compareValues(left[sortBy], right[sortBy], sortDirection);
      if (result !== 0) {
        return result;
      }
      return left.businessName.localeCompare(right.businessName);
    });

    const paged = items.slice(skip, skip + limit);

    return {
      activeTrials: trialRows.length,
      trialBusinesses: new Set(trialRows.map((row) => String(row.business))).size,
      overdueTrials: overdueTrials.length,
      convertedBusinessesEstimate,
      trialToPaidConversionRateEstimate,
      averageTrialAgeDays,
      data: paged.map(({ mrr: _mrr, name: _name, ...rest }) => rest),
      pagination: buildAdminPagination({ page, limit }, items.length, paged.length),
      hasEstimatedMetrics: true,
    };
  }

  private async getSubscriptionRows(
    query: AdminRevenueQueryDto,
  ): Promise<Array<Record<string, any>>> {
    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.subscriptionStatus) {
      match.status = query.subscriptionStatus;
    }

    const subscriptions = await this.subscriptionModel
      .find(match)
      .sort({ createdAt: -1, _id: -1 })
      .lean()
      .exec();
    const providerCountMap = await this.getBillableProviderCountMap(
      subscriptions.map((subscription) => subscription.business),
    );

    return subscriptions.map((subscription: any) => ({
      ...subscription,
      billableProvidersCount:
        providerCountMap.get(String(subscription.business)) ?? 0,
    }));
  }

  private async computeUsageRevenue(
    query: AdminRevenueQueryDto,
    start: Date,
    end: Date,
  ): Promise<{
    confirmedBookings: number;
    averageUsageAmountPerConfirmedBookingUsd: number;
    estimatedUsageRevenueUsd: number;
    averageUsageRevenuePerRevenueBusinessUsd: number;
    trends: Array<{ date: string; confirmedBookings: number; estimatedUsageRevenueUsd: number }>;
  }> {
    const bookingMatch: Record<string, unknown> = {
      status: { $in: ['confirmed', 'completed'] },
      startAt: { $gte: start, $lt: end },
    };
    if (query.businessId) {
      bookingMatch.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }

    const bookingRows = await this.bookingModel
      .aggregate([
        { $match: bookingMatch as any },
        {
          $group: {
            _id: {
              business: '$business',
              date: { $dateToString: { format: '%Y-%m-%d', date: '$startAt' } },
            },
            confirmedBookings: { $sum: 1 },
          },
        },
      ])
      .exec();

    const subscriptions = await this.getSubscriptionRows(query);
    const latestSubscriptionMap = this.buildLatestSubscriptionMap(subscriptions);
    const dayBuckets = this.buildDayBuckets(start, end);
    const trendMap = new Map(
      dayBuckets.map((date) => [
        date,
        { date, confirmedBookings: 0, estimatedUsageRevenueUsd: 0 },
      ]),
    );

    const businessBookingCounts = new Map<string, number>();
    let estimatedUsageRevenueUsd = 0;
    let confirmedBookings = 0;

    for (const row of bookingRows as any[]) {
      const businessId = String(row._id.business);
      const date = row._id.date;
      const bookingCount = Number(row.confirmedBookings ?? 0);
      const usageAmount = this.resolveUsageAmountUsd(
        latestSubscriptionMap.get(businessId) ?? null,
      );
      const revenue = bookingCount * usageAmount;

      confirmedBookings += bookingCount;
      estimatedUsageRevenueUsd += revenue;
      businessBookingCounts.set(
        businessId,
        (businessBookingCounts.get(businessId) ?? 0) + bookingCount,
      );

      const bucket = trendMap.get(date);
      if (bucket) {
        bucket.confirmedBookings += bookingCount;
        bucket.estimatedUsageRevenueUsd += revenue;
      }
    }

    const revenueBusinessCount = new Set(Array.from(businessBookingCounts.keys())).size;

    return {
      confirmedBookings,
      averageUsageAmountPerConfirmedBookingUsd:
        confirmedBookings > 0 ? estimatedUsageRevenueUsd / confirmedBookings : 0,
      estimatedUsageRevenueUsd,
      averageUsageRevenuePerRevenueBusinessUsd:
        revenueBusinessCount > 0
          ? estimatedUsageRevenueUsd / revenueBusinessCount
          : 0,
      trends: Array.from(trendMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    };
  }

  private async computeChurnSummary(
    query: AdminRevenueQueryDto,
    start: Date,
    end: Date,
  ): Promise<{ churnedMrrUsd: number; churnRate: number }> {
    const subscriptionRows = await this.getSubscriptionRows(query);
    const latestSubscriptionRows = Array.from(
      this.buildLatestSubscriptionMap(subscriptionRows).values(),
    );
    const churnedRows = subscriptionRows.filter(
      (row) =>
        this.isChurnedStatus(row.status) &&
        row.canceledAt &&
        row.canceledAt >= start &&
        row.canceledAt < end,
    );
    const activeRows = latestSubscriptionRows.filter((row) =>
      this.isActiveRevenueStatus(row.status),
    );

    return {
      churnedMrrUsd: churnedRows.reduce(
        (sum, row) => sum + this.resolveBaseAmountUsd(row),
        0,
      ),
      churnRate: activeRows.length > 0 ? churnedRows.length / activeRows.length : 0,
    };
  }

  private async computeTrialSummary(
    query: AdminRevenueQueryDto,
    start: Date,
    end: Date,
  ): Promise<{ trialToPaidConversionRateEstimate: number }> {
    const subscriptionRows = await this.getSubscriptionRows(query);
    const latestSubscriptionRows = Array.from(
      this.buildLatestSubscriptionMap(subscriptionRows).values(),
    );
    const trialPoolCreatedInRange = latestSubscriptionRows.filter(
      (row) => row.createdAt && row.createdAt >= start && row.createdAt < end,
    );
    const convertedBusinessesEstimate = trialPoolCreatedInRange.filter((row) =>
      this.isPaidRevenueStatus(row.status),
    ).length;

    return {
      trialToPaidConversionRateEstimate:
        trialPoolCreatedInRange.length > 0
          ? convertedBusinessesEstimate / trialPoolCreatedInRange.length
          : 0,
    };
  }

  private buildLatestSubscriptionMap(
    subscriptions: Array<Record<string, any>>,
  ): Map<string, Record<string, any>> {
    const map = new Map<string, Record<string, any>>();
    for (const row of subscriptions) {
      const businessId = String(row.business);
      if (!map.has(businessId)) {
        map.set(businessId, row);
      }
    }
    return map;
  }

  private resolvePeriod(query: AdminRevenueQueryDto): { start: Date; end: Date } {
    const now = new Date();
    const normalized = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    return {
      start:
        normalized.from ?? new Date(now.getFullYear(), now.getMonth(), 1),
      end: normalized.to ?? new Date(now.getFullYear(), now.getMonth() + 1, 1),
    };
  }

  private buildDayBuckets(start: Date, end: Date): string[] {
    const days: string[] = [];
    const cursor = new Date(start);
    cursor.setHours(0, 0, 0, 0);

    while (cursor < end) {
      days.push(cursor.toISOString().slice(0, 10));
      cursor.setDate(cursor.getDate() + 1);
    }

    return days;
  }

  private buildMonthBuckets(start: Date, end: Date): Date[] {
    const months: Date[] = [];
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);

    while (cursor < end) {
      months.push(new Date(cursor));
      cursor.setMonth(cursor.getMonth() + 1);
    }

    return months;
  }

  private resolveBaseAmountUsd(subscription: Record<string, any> | null): number {
    if (!subscription) {
      return 0;
    }

    return (
      this.resolveProviderSeatAmountUsd(subscription) *
      Number(subscription.billableProvidersCount ?? 0)
    );
  }

  private resolveProviderSeatAmountUsd(
    subscription: Record<string, any> | null,
  ): number {
    if (!subscription) {
      return DEFAULT_PROVIDER_SEAT_USD;
    }

    if (subscription.planSnapshot?.providerSeatAmountCents != null) {
      return Number(subscription.planSnapshot.providerSeatAmountCents) / 100;
    }

    if (subscription.planSnapshot?.baseAmountCents != null) {
      return Number(subscription.planSnapshot.baseAmountCents) / 100;
    }

    return this.isActiveRevenueStatus(subscription.status)
      ? DEFAULT_PROVIDER_SEAT_USD
      : 0;
  }

  private resolveUsageAmountUsd(subscription: Record<string, any> | null): number {
    if (!subscription) {
      return DEFAULT_CONFIRMED_BOOKING_USAGE_USD;
    }

    if (subscription.planSnapshot?.confirmedBookingUsageAmountCents != null) {
      return Number(subscription.planSnapshot.confirmedBookingUsageAmountCents) / 100;
    }

    return DEFAULT_CONFIRMED_BOOKING_USAGE_USD;
  }

  private isActiveRevenueStatus(status?: string): boolean {
    return !!status && ACTIVE_REVENUE_SUBSCRIPTION_STATUSES.includes(status);
  }

  private isPaidRevenueStatus(status?: string): boolean {
    return !!status && PAID_REVENUE_SUBSCRIPTION_STATUSES.includes(status);
  }

  private isChurnedStatus(status?: string): boolean {
    return !!status && CHURNED_SUBSCRIPTION_STATUSES.includes(status);
  }

  private compareValues(
    left: unknown,
    right: unknown,
    sortDirection: 1 | -1,
  ): number {
    if (left == null && right == null) {
      return 0;
    }
    if (left == null) {
      return 1;
    }
    if (right == null) {
      return -1;
    }

    if (typeof left === 'number' && typeof right === 'number') {
      return (left - right) * sortDirection;
    }

    if (left instanceof Date && right instanceof Date) {
      return (left.getTime() - right.getTime()) * sortDirection;
    }

    const leftValue =
      typeof left === 'string' && /^\d{4}-\d{2}-\d{2}/.test(left)
        ? new Date(left).getTime()
        : String(left).toLowerCase();
    const rightValue =
      typeof right === 'string' && /^\d{4}-\d{2}-\d{2}/.test(right)
        ? new Date(right).getTime()
        : String(right).toLowerCase();

    if (typeof leftValue === 'number' && typeof rightValue === 'number') {
      return (leftValue - rightValue) * sortDirection;
    }

    return String(leftValue).localeCompare(String(rightValue)) * sortDirection;
  }

  private toObjectIdOrThrow(value: string, fieldName: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }

    return new Types.ObjectId(value);
  }

  private async getBillableProviderCountMap(
    businessIds: Array<Types.ObjectId | string>,
  ): Promise<Map<string, number>> {
    if (!businessIds.length) {
      return new Map();
    }

    const rows = await this.memberModel
      .aggregate([
        {
          $match: {
            business: {
              $in: businessIds.map((businessId) =>
                businessId instanceof Types.ObjectId
                  ? businessId
                  : new Types.ObjectId(businessId),
              ),
            },
            status: 'active',
            isBookableProvider: true,
          },
        },
        {
          $group: {
            _id: '$business',
            count: { $sum: 1 },
          },
        },
      ])
      .exec();

    return new Map(
      (rows as any[]).map((row) => [String(row._id), Number(row.count ?? 0)]),
    );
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
