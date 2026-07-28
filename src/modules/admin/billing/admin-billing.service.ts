import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StripeService } from '../../../integrations/stripe/stripe.service';
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCES,
  AUDIT_SOURCES,
} from '../../../shared/constants/audit.constants';
import { AuditLogsService } from '../../../shared/services/audit-logs.service';
import {
  Booking,
  BookingDocument,
} from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessDocument,
} from '../../businesses/schemas/business.schema';
import {
  BusinessBillingUsageEvent,
  BusinessBillingUsageEventDocument,
} from '../../businesses/schemas/billing-usage-event.schema';
import {
  BusinessInvoice,
  BusinessInvoiceDocument,
} from '../../businesses/schemas/business-invoice.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from '../../businesses/schemas/subscription.schema';
import {
  Customer,
  CustomerDocument,
} from '../../customers/schemas/customer.schema';
import {
  Payment,
  PaymentDocument,
} from '../../payments/schemas/payment.schema';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import { User, UserDocument } from '../../users/schemas/user.schema';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminBillingInvoicesResponseDto,
  AdminBillingPaymentsQueryDto,
  AdminBillingPaymentDetailResponseDto,
  AdminBillingPaymentsResponseDto,
  AdminBillingPricingResponseDto,
  AdminBillingRetryResponseDto,
  AdminBillingSubscriptionsQueryDto,
  AdminBillingSubscriptionDetailResponseDto,
  AdminBillingSubscriptionsResponseDto,
  AdminBillingSubscriptionUpdateDto,
} from './dto';

const STATIC_PRICING = {
  code: 'mira_basic',
  name: 'MIRA Basic',
  baseAmountUsd: 50,
  providerSeatAmountUsd: 0,
  confirmedBookingUsageAmountUsd: 0.75,
  currency: 'USD',
  interval: 'month',
} as const;

@Injectable()
export class AdminBillingService {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(BusinessInvoice.name)
    private readonly businessInvoiceModel: Model<BusinessInvoiceDocument>,
    @InjectModel(BusinessBillingUsageEvent.name)
    private readonly billingUsageEventModel: Model<BusinessBillingUsageEventDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly stripeService: StripeService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getSubscriptions(
    query: AdminBillingSubscriptionsQueryDto,
  ): Promise<AdminBillingSubscriptionsResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'createdAt';

    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.status) {
      match.status = query.status;
    }

    const pipeline = this.buildSubscriptionPipeline(match, query.search);
    const countRows = await this.subscriptionModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await this.subscriptionModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();
    const providerCountMap = await this.getBillableProviderCountMap(
      (rows as any[]).map((row) => row.businessDoc?._id ?? row.business),
    );

    return {
      data: (rows as any[]).map((row) => {
        const businessId = String(row.businessDoc?._id ?? row.business);
        const billableProvidersCount = providerCountMap.get(businessId) ?? 0;
        const providerSeatAmountUsd = this.resolveProviderSeatAmountUsd(row);

        return {
          id: String(row._id),
          business: {
            id: row.businessDoc?._id ? String(row.businessDoc._id) : '',
            name: row.businessDoc?.name ?? 'Unknown business',
          },
          status: row.status,
          mrr: this.resolveRecurringMonthlyAmountUsd(
            row,
            billableProvidersCount,
          ),
          billableProvidersCount,
          providerSeatAmountUsd,
          usageAmountPerConfirmedBookingUsd: this.resolveUsageAmountUsd(row),
          currency: this.resolveCurrency(row),
          interval: row.planSnapshot?.interval ?? STATIC_PRICING.interval,
          currentPeriodStart: this.toIsoOrNull(row.currentPeriodStart),
          currentPeriodEnd: this.toIsoOrNull(row.currentPeriodEnd),
          cancelAtPeriodEnd: row.cancelAtPeriodEnd === true,
          lastPaymentStatus: row.stripe?.lastPaymentStatus ?? null,
          autoChargeReadyAt: this.toIsoOrNull(row.stripe?.autoChargeReadyAt),
          paymentMethodCard: row.stripe?.paymentMethodCard
            ? {
                brand: row.stripe.paymentMethodCard.brand ?? null,
                last4: row.stripe.paymentMethodCard.last4 ?? null,
              }
            : null,
          createdAt: this.toIsoOrNull(row.createdAt),
        };
      }),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getSubscription(
    subscriptionId: string,
  ): Promise<AdminBillingSubscriptionDetailResponseDto> {
    const subscription = await this.requireSubscription(subscriptionId);
    const [business, billableProvidersCount] = await Promise.all([
      this.businessModel
        .findById(subscription.business)
        .select('name')
        .lean()
        .exec(),
      this.getBillableProviderCount(subscription.business),
    ]);
    const providerSeatAmountUsd =
      this.resolveProviderSeatAmountUsd(subscription);

    return {
      id: String(subscription._id),
      business: {
        id: business?._id
          ? String(business._id)
          : String(subscription.business),
        name: business?.name ?? 'Unknown business',
      },
      status: subscription.status,
      planCode: subscription.planSnapshot?.code ?? STATIC_PRICING.code,
      planName: subscription.planSnapshot?.name ?? STATIC_PRICING.name,
      baseAmountUsd: this.resolveBaseAmountUsd(subscription),
      billableProvidersCount,
      providerSeatAmountUsd,
      confirmedBookingUsageAmountUsd: this.resolveUsageAmountUsd(subscription),
      currency: this.resolveCurrency(subscription),
      interval: subscription.planSnapshot?.interval ?? STATIC_PRICING.interval,
      currentPeriodStart: this.toIsoOrNull(subscription.currentPeriodStart),
      currentPeriodEnd: this.toIsoOrNull(subscription.currentPeriodEnd),
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd === true,
      canceledAt: this.toIsoOrNull(subscription.canceledAt),
      stripeCustomerId: subscription.stripe?.customerId ?? null,
      paymentMethodId: subscription.stripe?.paymentMethodId ?? null,
      paymentMethodType: subscription.stripe?.paymentMethodType ?? null,
      lastPaymentIntentId: subscription.stripe?.lastPaymentIntentId ?? null,
      lastPaymentStatus: subscription.stripe?.lastPaymentStatus ?? null,
      autoChargeReadyAt: this.toIsoOrNull(
        subscription.stripe?.autoChargeReadyAt,
      ),
      paymentMethodCard: subscription.stripe?.paymentMethodCard
        ? {
            brand: subscription.stripe.paymentMethodCard.brand ?? null,
            last4: subscription.stripe.paymentMethodCard.last4 ?? null,
          }
        : null,
      metadata: subscription.metadata ?? {},
      createdAt: this.toIsoOrNull((subscription as any).createdAt),
      updatedAt: this.toIsoOrNull((subscription as any).updatedAt),
    };
  }

  async updateSubscription(
    subscriptionId: string,
    body: AdminBillingSubscriptionUpdateDto,
    actorUserId?: string,
  ): Promise<AdminBillingSubscriptionDetailResponseDto> {
    const subscription = await this.requireSubscription(subscriptionId);
    const update: Record<string, unknown> = {};

    if (body.status) {
      update.status = body.status;
      if (body.status === 'canceled' && !subscription.canceledAt) {
        update.canceledAt = new Date();
      }
      if (body.status !== 'canceled') {
        update.canceledAt = null;
      }
    }

    if (typeof body.cancelAtPeriodEnd === 'boolean') {
      update.cancelAtPeriodEnd = body.cancelAtPeriodEnd;
    }

    if (body.metadata) {
      update.metadata = {
        ...(subscription.metadata ?? {}),
        ...body.metadata,
      };
    }

    if (Object.keys(update).length === 0) {
      return this.getSubscription(subscriptionId);
    }

    await this.subscriptionModel
      .updateOne({ _id: subscription._id }, { $set: update })
      .exec();

    this.auditLogsService.log({
      business: subscription.business,
      user: actorUserId,
      actorType: actorUserId ? 'user' : 'system',
      action: AUDIT_ACTIONS.businessUpdated,
      resource: AUDIT_RESOURCES.subscription,
      resourceId: subscription._id,
      before: {
        status: subscription.status,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        metadata: subscription.metadata ?? {},
      },
      after: update,
      source: AUDIT_SOURCES.api,
    });

    return this.getSubscription(subscriptionId);
  }

  async getPayments(
    query: AdminBillingPaymentsQueryDto,
  ): Promise<AdminBillingPaymentsResponseDto> {
    return this.listPayments(query);
  }

  async getFailedPayments(
    query: AdminBillingPaymentsQueryDto,
  ): Promise<AdminBillingPaymentsResponseDto> {
    return this.listPayments({
      ...query,
      status: 'failed',
    });
  }

  async getPayment(
    paymentId: string,
  ): Promise<AdminBillingPaymentDetailResponseDto> {
    const payment = await this.requirePayment(paymentId);
    const [business, customer, booking] = await Promise.all([
      this.businessModel
        .findById(payment.business)
        .select('name')
        .lean()
        .exec(),
      this.customerModel
        .findById(payment.customer)
        .select('name email')
        .lean()
        .exec(),
      this.bookingModel
        .findById(payment.booking)
        .select('status paymentStatus')
        .lean()
        .exec(),
    ]);

    return this.mapPaymentDetail(payment, business, customer, booking);
  }

  async retryPayment(
    paymentId: string,
    actorUserId?: string,
  ): Promise<AdminBillingRetryResponseDto> {
    const payment = await this.requirePayment(paymentId);
    const [business, booking] = await Promise.all([
      this.businessModel.findById(payment.business).lean().exec(),
      this.bookingModel.findById(payment.booking).exec(),
    ]);

    if (!business || !booking) {
      throw new NotFoundException('Linked business or booking not found');
    }

    const retryContext = this.resolveRetryContext(payment, business);
    if (!retryContext.supported) {
      return {
        paymentId: String(payment._id),
        attempted: false,
        succeeded: false,
        provider: 'stripe',
        supported: false,
        status: payment.status,
        paymentIntentId: payment.stripe?.paymentIntentId ?? null,
        message: retryContext.reason,
      };
    }

    try {
      const result = await this.stripeService.chargeSavedCard({
        amountCents: Math.round(Number(payment.amount ?? 0) * 100),
        currency: (payment.currency || 'USD').toLowerCase(),
        customerId: retryContext.customerId!,
        paymentMethodId: retryContext.paymentMethodId!,
        metadata: {
          flow: 'admin_billing_retry',
          paymentId: String(payment._id),
          bookingId: String(payment.booking),
          businessId: String(payment.business),
        },
        description: `Admin retry for payment ${String(payment._id)}`,
      });

      const nextPaymentStatus = result.succeeded ? 'succeeded' : 'failed';
      const nextBookingStatus = result.succeeded
        ? 'paid'
        : booking.paymentStatus;

      await this.paymentModel
        .updateOne(
          { _id: payment._id },
          {
            $set: {
              status: nextPaymentStatus,
              'stripe.paymentIntentId': result.paymentIntentId,
              'stripe.customerId': retryContext.customerId,
              'stripe.paymentMethodId': retryContext.paymentMethodId,
            },
          },
        )
        .exec();

      if (result.succeeded) {
        await this.bookingModel
          .updateOne(
            { _id: booking._id },
            { $set: { paymentStatus: nextBookingStatus } },
          )
          .exec();
      }

      this.auditLogsService.log({
        business: payment.business,
        user: actorUserId,
        actorType: actorUserId ? 'user' : 'system',
        action: result.succeeded
          ? AUDIT_ACTIONS.bookingPaymentSucceeded
          : AUDIT_ACTIONS.bookingPaymentFailed,
        resource: AUDIT_RESOURCES.payment,
        resourceId: payment._id,
        before: {
          status: payment.status,
          paymentIntentId: payment.stripe?.paymentIntentId ?? null,
        },
        after: {
          status: nextPaymentStatus,
          paymentIntentId: result.paymentIntentId,
        },
        source: AUDIT_SOURCES.api,
      });

      return {
        paymentId: String(payment._id),
        attempted: true,
        succeeded: result.succeeded,
        provider: 'stripe',
        supported: true,
        status: nextPaymentStatus,
        paymentIntentId: result.paymentIntentId,
        message: result.succeeded
          ? 'Payment retry succeeded'
          : 'Payment retry did not succeed',
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Payment retry failed';

      await this.paymentModel
        .updateOne({ _id: payment._id }, { $set: { status: 'failed' } })
        .exec();

      this.auditLogsService.log({
        business: payment.business,
        user: actorUserId,
        actorType: actorUserId ? 'user' : 'system',
        action: AUDIT_ACTIONS.bookingPaymentFailed,
        resource: AUDIT_RESOURCES.payment,
        resourceId: payment._id,
        before: {
          status: payment.status,
        },
        after: {
          status: 'failed',
          error: message,
        },
        outcome: 'failed',
        source: AUDIT_SOURCES.api,
      });

      return {
        paymentId: String(payment._id),
        attempted: true,
        succeeded: false,
        provider: 'stripe',
        supported: true,
        status: 'failed',
        paymentIntentId: payment.stripe?.paymentIntentId ?? null,
        message,
      };
    }
  }

  async getInvoices(
    query: AdminBillingSubscriptionsQueryDto,
  ): Promise<AdminBillingInvoicesResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const { from, to } = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.status) {
      match.status = query.status;
    }

    const invoiceMatch: Record<string, unknown> = { ...match };
    if (from || to) {
      invoiceMatch.periodStart = {};
      if (from) {
        (invoiceMatch.periodStart as Record<string, Date>).$gte = from;
      }
      if (to) {
        (invoiceMatch.periodStart as Record<string, Date>).$lt = to;
      }
    }

    const storedInvoices = await this.businessInvoiceModel
      .find(invoiceMatch)
      .sort({ periodStart: -1, _id: -1 })
      .lean()
      .exec();

    const invoiceBusinessIds = Array.from(
      new Set(storedInvoices.map((invoice: any) => String(invoice.business))),
    );
    const storedInvoiceBusinesses = await this.businessModel
      .find(
        invoiceBusinessIds.length > 0
          ? {
              _id: {
                $in: invoiceBusinessIds.map((id) => new Types.ObjectId(id)),
              },
            }
          : { _id: null },
      )
      .select('name')
      .lean()
      .exec();

    if (storedInvoices.length > 0) {
      const businessMap = new Map(
        storedInvoiceBusinesses.map((business: any) => [
          String(business._id),
          business,
        ]),
      );
      const filteredStored = storedInvoices.filter((invoice: any) => {
        if (!query.search?.trim()) {
          return true;
        }
        const businessName =
          businessMap.get(String(invoice.business))?.name ?? 'Unknown business';
        return businessName.match(
          new RegExp(this.escapeRegex(query.search.trim()), 'i'),
        );
      });

      const paged = filteredStored.slice(skip, skip + limit);
      return {
        data: paged.map((invoice: any) => {
          const businessId = String(invoice.business);
          const businessName =
            businessMap.get(businessId)?.name ?? 'Unknown business';
          return {
            id: String(invoice._id),
            business: {
              id: businessId,
              name: businessName,
            },
            subscriptionId: invoice.subscription
              ? String(invoice.subscription)
              : '',
            status: invoice.status,
            currency: invoice.currency ?? 'USD',
            baseAmountUsd: Number(invoice.totals?.baseChargeUsd ?? 0),
            billableProvidersCount: Number(
              invoice.summary?.billableProvidersCount ??
                invoice.seatSnapshot?.billableProvidersCount ??
                0,
            ),
            providerSeatAmountUsd: Number(
              invoice.summary?.providerSeatAmountUsd ??
                invoice.seatSnapshot?.providerSeatAmountUsd ??
                0,
            ),
            providerSeatChargeUsd: Number(
              invoice.totals?.providerSeatChargeUsd ??
                invoice.seatSnapshot?.providerSeatChargeUsd ??
                0,
            ),
            usageAmountUsd: Number(
              invoice.totals?.usageChargeUsd ??
                invoice.usageSnapshot?.usageAmountUsd ??
                0,
            ),
            totalAmountUsd: Number(invoice.totals?.totalUsd ?? 0),
            confirmedBookings: Number(
              invoice.summary?.billableBookingsCount ??
                invoice.usageSnapshot?.billableBookingsCount ??
                0,
            ),
            providerBreakdown: Array.isArray(invoice.providerBreakdown)
              ? invoice.providerBreakdown.map((provider: any) => ({
                  memberId: provider.memberId ?? null,
                  providerName: provider.providerName,
                  confirmedBookings: Number(provider.billableBookings ?? 0),
                  seatChargeUsd: Number(provider.seatChargeUsd ?? 0),
                  usageChargeUsd: Number(provider.usageChargeUsd ?? 0),
                  totalAmountUsd: Number(provider.totalAmountUsd ?? 0),
                }))
              : [],
            periodStart: this.toIsoOrNull(invoice.periodStart),
            periodEnd: this.toIsoOrNull(invoice.periodEnd),
            servicePeriodStart: this.toIsoOrNull(invoice.servicePeriodStart),
            servicePeriodEnd: this.toIsoOrNull(invoice.servicePeriodEnd),
            usagePeriodStart: this.toIsoOrNull(invoice.usagePeriodStart),
            usagePeriodEnd: this.toIsoOrNull(invoice.usagePeriodEnd),
            estimated: false,
          };
        }),
        pagination: buildAdminPagination(
          { page, limit },
          filteredStored.length,
          paged.length,
        ),
        hasEstimatedMetrics: false,
      };
    }

    const subscriptions = await this.subscriptionModel
      .find(match)
      .sort({ createdAt: -1, _id: -1 })
      .lean()
      .exec();
    const businessIds = subscriptions.map(
      (subscription) => subscription.business,
    );
    const [businesses, providerCountMap] = await Promise.all([
      this.businessModel
        .find({ _id: { $in: businessIds } })
        .select('name')
        .lean()
        .exec(),
      this.getBillableProviderCountMap(businessIds),
    ]);
    const businessMap = new Map(
      businesses.map((business: any) => [String(business._id), business]),
    );

    const invoiceItems = await Promise.all(
      subscriptions.map(async (subscription: any) => {
        const periodStart =
          subscription.currentPeriodStart ??
          from ??
          subscription.createdAt ??
          new Date();
        const periodEnd =
          subscription.currentPeriodEnd ??
          to ??
          new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 1);
        const usagePeriodStart = periodStart;
        const usagePeriodEnd = periodEnd;
        const servicePeriodStart = periodEnd;
        const servicePeriodEnd = new Date(servicePeriodStart);
        servicePeriodEnd.setMonth(servicePeriodEnd.getMonth() + 1);
        const billableProvidersCount =
          providerCountMap.get(String(subscription.business)) ?? 0;
        const providerSeatAmountUsd =
          this.resolveProviderSeatAmountUsd(subscription);
        const baseAmountUsd = this.resolveBaseAmountUsd(subscription);
        const providerBreakdown = await this.getInvoiceProviderBreakdown(
          subscription.business,
          usagePeriodStart,
          usagePeriodEnd,
          providerSeatAmountUsd,
          this.resolveUsageAmountUsd(subscription),
        );
        const confirmedBookings = providerBreakdown.reduce(
          (sum, provider) => sum + provider.confirmedBookings,
          0,
        );
        const providerSeatChargeUsd = this.resolveSeatChargeUsd(
          subscription,
          billableProvidersCount,
        );
        const usageAmountUsd = providerBreakdown.reduce(
          (sum, provider) => sum + provider.usageChargeUsd,
          0,
        );

        return {
          id: `inv_${String(subscription._id)}_${periodStart.toISOString().slice(0, 10)}`,
          business: {
            id: String(subscription.business),
            name:
              businessMap.get(String(subscription.business))?.name ??
              'Unknown business',
          },
          subscriptionId: String(subscription._id),
          status: this.mapInvoiceStatus(subscription.status),
          currency: this.resolveCurrency(subscription),
          baseAmountUsd,
          billableProvidersCount,
          providerSeatAmountUsd,
          providerSeatChargeUsd,
          usageAmountUsd,
          totalAmountUsd:
            baseAmountUsd + providerSeatChargeUsd + usageAmountUsd,
          confirmedBookings,
          providerBreakdown,
          periodStart: this.toIsoOrNull(usagePeriodStart),
          periodEnd: this.toIsoOrNull(usagePeriodEnd),
          servicePeriodStart: this.toIsoOrNull(servicePeriodStart),
          servicePeriodEnd: this.toIsoOrNull(servicePeriodEnd),
          usagePeriodStart: this.toIsoOrNull(usagePeriodStart),
          usagePeriodEnd: this.toIsoOrNull(usagePeriodEnd),
          estimated: true,
          createdAt: periodStart,
          name:
            businessMap.get(String(subscription.business))?.name ??
            'Unknown business',
        };
      }),
    );

    const search = query.search?.trim();
    const filtered = invoiceItems.filter((row) =>
      search ? row.name.match(new RegExp(this.escapeRegex(search), 'i')) : true,
    );

    filtered.sort((left, right) => {
      const result = this.compareValues(
        left.createdAt,
        right.createdAt,
        sortDirection,
      );
      if (result !== 0) {
        return result;
      }
      return left.name.localeCompare(right.name);
    });

    const paged = filtered.slice(skip, skip + limit);

    return {
      data: paged.map(
        ({ createdAt: _createdAt, name: _name, ...rest }) => rest,
      ),
      pagination: buildAdminPagination(
        { page, limit },
        filtered.length,
        paged.length,
      ),
      hasEstimatedMetrics: true,
    };
  }

  async getPricing(): Promise<AdminBillingPricingResponseDto> {
    return {
      plan: {
        code: STATIC_PRICING.code,
        name: STATIC_PRICING.name,
        baseAmountUsd: STATIC_PRICING.baseAmountUsd,
        providerSeatAmountUsd: STATIC_PRICING.providerSeatAmountUsd,
        confirmedBookingUsageAmountUsd:
          STATIC_PRICING.confirmedBookingUsageAmountUsd,
        currency: STATIC_PRICING.currency,
        interval: STATIC_PRICING.interval,
        billingEntity: 'business_owner',
        invoiceStrategy: 'next_cycle_base_plus_closed_cycle_usage',
        notes: [
          'Single static SaaS plan',
          'Base monthly platform fee is charged in advance for the upcoming cycle',
          'Confirmed booking usage is charged in arrears for the cycle that just closed',
          'The business owner receives one invoice that combines upcoming access and prior-cycle usage',
        ],
      },
      generatedAt: new Date().toISOString(),
    };
  }

  private async listPayments(
    query: AdminBillingPaymentsQueryDto,
  ): Promise<AdminBillingPaymentsResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'createdAt';

    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.customerId) {
      match.customer = this.toObjectIdOrThrow(query.customerId, 'customerId');
    }
    if (query.bookingId) {
      match.booking = this.toObjectIdOrThrow(query.bookingId, 'bookingId');
    }
    if (query.status) {
      match.status = query.status;
    }

    const pipeline = this.buildPaymentsPipeline(match, query.search);
    const countRows = await this.paymentModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await this.paymentModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => this.mapPaymentListItem(row)),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  private buildSubscriptionPipeline(
    match: Record<string, unknown>,
    search?: string,
  ) {
    const pipeline: any[] = [
      { $match: match },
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

    if (search?.trim()) {
      const regex = new RegExp(this.escapeRegex(search.trim()), 'i');
      pipeline.push({
        $match: {
          $or: [
            { 'businessDoc.name': regex },
            { status: regex },
            { 'planSnapshot.name': regex },
            { 'stripe.customerId': regex },
          ],
        },
      });
    }

    return pipeline;
  }

  private buildPaymentsPipeline(
    match: Record<string, unknown>,
    search?: string,
  ) {
    const pipeline: any[] = [
      { $match: match },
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
        $lookup: {
          from: 'bookings',
          localField: 'booking',
          foreignField: '_id',
          as: 'bookingDoc',
        },
      },
      {
        $addFields: {
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
          bookingDoc: { $arrayElemAt: ['$bookingDoc', 0] },
        },
      },
    ];

    if (search?.trim()) {
      const regex = new RegExp(this.escapeRegex(search.trim()), 'i');
      pipeline.push({
        $match: {
          $or: [
            { 'businessDoc.name': regex },
            { 'customerDoc.name': regex },
            { 'customerDoc.email': regex },
            { status: regex },
            { 'stripe.paymentIntentId': regex },
            { 'stripe.checkoutSessionId': regex },
          ],
        },
      });
    }

    return pipeline;
  }

  private mapPaymentListItem(row: any) {
    return {
      id: String(row._id),
      business: {
        id: row.businessDoc?._id ? String(row.businessDoc._id) : '',
        name: row.businessDoc?.name ?? 'Unknown business',
      },
      customer: {
        id: row.customerDoc?._id ? String(row.customerDoc._id) : null,
        name: row.customerDoc?.name ?? null,
        email: row.customerDoc?.email ?? null,
      },
      booking: {
        id: row.bookingDoc?._id ? String(row.bookingDoc._id) : null,
        status: row.bookingDoc?.status ?? null,
        paymentStatus: row.bookingDoc?.paymentStatus ?? null,
      },
      amount: Number(row.amount ?? 0),
      currency: row.currency ?? 'USD',
      status: row.status,
      stripe: row.stripe
        ? {
            paymentIntentId: row.stripe.paymentIntentId ?? null,
            checkoutSessionId: row.stripe.checkoutSessionId ?? null,
            customerId: row.stripe.customerId ?? null,
            paymentMethodId: row.stripe.paymentMethodId ?? null,
            receiptUrl: row.stripe.receiptUrl ?? null,
          }
        : null,
      refundReason: row.refundReason ?? null,
      retrySupported: this.isPaymentRetrySupported(row),
      createdAt: this.toIsoOrNull(row.createdAt),
    };
  }

  private mapPaymentDetail(
    payment: Record<string, any>,
    business: Record<string, any> | null,
    customer: Record<string, any> | null,
    booking: Record<string, any> | null,
  ): AdminBillingPaymentDetailResponseDto {
    return {
      id: String(payment._id),
      business: {
        id: business?._id ? String(business._id) : String(payment.business),
        name: business?.name ?? 'Unknown business',
      },
      customer: {
        id: customer?._id ? String(customer._id) : String(payment.customer),
        name: customer?.name ?? null,
        email: customer?.email ?? null,
      },
      booking: {
        id: booking?._id ? String(booking._id) : String(payment.booking),
        status: booking?.status ?? null,
        paymentStatus: booking?.paymentStatus ?? null,
      },
      amount: Number(payment.amount ?? 0),
      currency: payment.currency ?? 'USD',
      status: payment.status,
      stripe: payment.stripe
        ? {
            paymentIntentId: payment.stripe.paymentIntentId ?? null,
            checkoutSessionId: payment.stripe.checkoutSessionId ?? null,
            customerId: payment.stripe.customerId ?? null,
            paymentMethodId: payment.stripe.paymentMethodId ?? null,
            receiptUrl: payment.stripe.receiptUrl ?? null,
          }
        : null,
      refundReason: payment.refundReason ?? null,
      retrySupported: this.isPaymentRetrySupported(payment),
      createdAt: this.toIsoOrNull(payment.createdAt),
      updatedAt: this.toIsoOrNull(payment.updatedAt),
    };
  }

  private mapInvoiceStatus(subscriptionStatus?: string): string {
    switch (subscriptionStatus) {
      case 'paid':
      case 'active':
        return 'paid';
      case 'trialing':
        return 'trialing';
      case 'past_due':
      case 'unpaid':
        return 'past_due';
      case 'failed':
        return 'failed';
      case 'canceled':
      case 'expired':
        return 'closed';
      default:
        return 'open';
    }
  }

  private resolveRetryContext(
    payment: Record<string, any>,
    business: Record<string, any>,
  ): {
    supported: boolean;
    customerId?: string;
    paymentMethodId?: string;
    reason?: string;
  } {
    const customerId =
      payment.stripe?.customerId ??
      business.billing?.stripeCustomerId ??
      undefined;
    const paymentMethodId =
      payment.stripe?.paymentMethodId ??
      business.billing?.defaultPaymentMethodId ??
      undefined;

    if (payment.status !== 'failed') {
      return {
        supported: false,
        reason: 'Only failed payments can be retried',
      };
    }

    if (!customerId || !paymentMethodId) {
      return {
        supported: false,
        reason: 'Retry requires a Stripe customer and default payment method',
      };
    }

    return {
      supported: true,
      customerId,
      paymentMethodId,
    };
  }

  private isPaymentRetrySupported(payment: Record<string, any>): boolean {
    return (
      payment.status === 'failed' &&
      Boolean(payment.stripe?.customerId) &&
      Boolean(payment.stripe?.paymentMethodId)
    );
  }

  private resolveBaseAmountUsd(subscription: Record<string, any> | null): number {
    if (subscription?.baseMonthlyFeeUsd != null) {
      return Number(subscription.baseMonthlyFeeUsd);
    }

    if (subscription?.planSnapshot?.baseAmountCents != null) {
      return Number(subscription.planSnapshot.baseAmountCents) / 100;
    }

    return STATIC_PRICING.baseAmountUsd;
  }

  private resolveProviderSeatAmountUsd(
    subscription: Record<string, any> | null,
  ): number {
    if (subscription?.planSnapshot?.providerSeatAmountCents != null) {
      return Number(subscription.planSnapshot.providerSeatAmountCents) / 100;
    }

    return STATIC_PRICING.providerSeatAmountUsd;
  }

  private resolveSeatChargeUsd(
    subscription: Record<string, any> | null,
    billableProvidersCount: number,
  ): number {
    return (
      this.resolveProviderSeatAmountUsd(subscription) * billableProvidersCount
    );
  }

  private resolveRecurringMonthlyAmountUsd(
    subscription: Record<string, any> | null,
    billableProvidersCount: number,
  ): number {
    return (
      this.resolveBaseAmountUsd(subscription) +
      this.resolveSeatChargeUsd(subscription, billableProvidersCount)
    );
  }

  private resolveUsageAmountUsd(
    subscription: Record<string, any> | null,
  ): number {
    if (subscription?.planSnapshot?.confirmedBookingUsageAmountCents != null) {
      return (
        Number(subscription.planSnapshot.confirmedBookingUsageAmountCents) / 100
      );
    }

    return STATIC_PRICING.confirmedBookingUsageAmountUsd;
  }

  private resolveCurrency(subscription: Record<string, any> | null): string {
    return (
      subscription?.planSnapshot?.currency?.toUpperCase?.() ??
      STATIC_PRICING.currency
    );
  }

  private async getBillableProviderCount(
    businessId: Types.ObjectId | string,
  ): Promise<number> {
    const counts = await this.getBillableProviderCountMap([businessId]);
    return counts.get(String(businessId)) ?? 0;
  }

  private async getBillableProviderCountMap(
    businessIds: Array<Types.ObjectId | string>,
  ): Promise<Map<string, number>> {
    const objectIds = businessIds.map((businessId) =>
      this.toObjectIdValue(businessId),
    );

    if (!objectIds.length) {
      return new Map();
    }

    const rows = await this.memberModel
      .aggregate([
        {
          $match: {
            business: { $in: objectIds },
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

  private async getInvoiceProviderBreakdown(
    businessId: Types.ObjectId | string,
    periodStart: Date,
    periodEnd: Date,
    providerSeatAmountUsd: number,
    usageAmountPerConfirmedBookingUsd: number,
  ): Promise<
    Array<{
      memberId: string | null;
      providerName: string;
      confirmedBookings: number;
      seatChargeUsd: number;
      usageChargeUsd: number;
      totalAmountUsd: number;
    }>
  > {
    const businessObjectId = this.toObjectIdValue(businessId);
    const members = await this.memberModel
      .find({
        business: businessObjectId,
        status: 'active',
        isBookableProvider: true,
      })
      .select('user providerDisplayName')
      .lean()
      .exec();
    const usageEventMatch = {
      business: businessObjectId,
      billable: true,
      provider: { $exists: true, $ne: null },
      subscriptionPeriodStart: periodStart,
      subscriptionPeriodEnd: periodEnd,
    };

    const [usageEventRows, usageEventBookingIds] = await Promise.all([
      this.billingUsageEventModel
        .aggregate([
          { $match: usageEventMatch },
          {
            $group: {
              _id: '$provider',
              bookingCount: { $sum: 1 },
              providerNameSnapshot: { $first: '$providerNameSnapshot' },
            },
          },
        ])
        .exec(),
      this.billingUsageEventModel.distinct('booking', usageEventMatch).exec(),
    ]);

    const legacyBookingRows = await this.bookingModel
      .aggregate([
        {
          $match: {
            business: businessObjectId,
            createdAt: { $gte: periodStart, $lt: periodEnd },
            provider: { $exists: true, $ne: null },
            ...(Array.isArray(usageEventBookingIds) &&
            usageEventBookingIds.length > 0
              ? { _id: { $nin: usageEventBookingIds } }
              : {}),
          },
        },
        {
          $group: {
            _id: '$provider',
            bookingCount: { $sum: 1 },
          },
        },
      ])
      .exec();

    const memberMap = new Map(
      (members as any[]).map((member) => [
        String(member._id),
        {
          memberId: member._id ? String(member._id) : null,
          providerDisplayName: member.providerDisplayName ?? null,
          userId: member.user ? String(member.user) : null,
        },
      ]),
    );

    const usageMap = new Map<
      string,
      { bookingCount: number; providerNameSnapshot?: string | null }
    >();

    for (const row of usageEventRows as any[]) {
      const providerMemberId = row?._id ? String(row._id) : null;
      if (!providerMemberId) {
        continue;
      }

      usageMap.set(providerMemberId, {
        bookingCount: Number(row.bookingCount ?? 0),
        providerNameSnapshot: row.providerNameSnapshot ?? null,
      });
    }

    for (const row of legacyBookingRows as any[]) {
      const providerMemberId = row?._id ? String(row._id) : null;
      if (!providerMemberId) {
        continue;
      }

      const current = usageMap.get(providerMemberId);
      usageMap.set(providerMemberId, {
        bookingCount:
          (current?.bookingCount ?? 0) + Number(row.bookingCount ?? 0),
        providerNameSnapshot: current?.providerNameSnapshot ?? null,
      });
    }

    const providerMemberIds = Array.from(
      new Set([
        ...Array.from(memberMap.keys()),
        ...Array.from(usageMap.keys()),
      ]),
    );
    const providerUserIds = Array.from(
      new Set(
        Array.from(memberMap.values())
          .map((member) => member.userId)
          .filter((value): value is string => Boolean(value)),
      ),
    );
    const users = providerUserIds.length
      ? await this.userModel
          .find({
            _id: { $in: providerUserIds.map((id) => new Types.ObjectId(id)) },
          })
          .select('name')
          .lean()
          .exec()
      : [];
    const userMap = new Map(
      users.map((user: any) => [String(user._id), user.name ?? null]),
    );

    return providerMemberIds.map((providerMemberId) => {
      const member = memberMap.get(providerMemberId);
      const usage = usageMap.get(providerMemberId);
      const confirmedBookings = usage?.bookingCount ?? 0;
      const providerName =
        member?.providerDisplayName ||
        usage?.providerNameSnapshot ||
        (member?.userId ? userMap.get(member.userId) : null) ||
        'Unknown provider';
      const seatChargeUsd = member ? providerSeatAmountUsd : 0;
      const usageChargeUsd =
        confirmedBookings * usageAmountPerConfirmedBookingUsd;

      return {
        memberId: member?.memberId ?? null,
        providerName,
        confirmedBookings,
        seatChargeUsd,
        usageChargeUsd,
        totalAmountUsd: seatChargeUsd + usageChargeUsd,
      };
    });
  }

  private async requireSubscription(
    subscriptionId: string,
  ): Promise<BusinessSubscriptionDocument> {
    if (!Types.ObjectId.isValid(subscriptionId)) {
      throw new BadRequestException('Invalid subscriptionId');
    }

    const subscription = await this.subscriptionModel
      .findById(subscriptionId)
      .exec();
    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    return subscription;
  }

  private async requirePayment(paymentId: string): Promise<PaymentDocument> {
    if (!Types.ObjectId.isValid(paymentId)) {
      throw new BadRequestException('Invalid paymentId');
    }

    const payment = await this.paymentModel.findById(paymentId).exec();
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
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

    const leftText = String(left).toLowerCase();
    const rightText = String(right).toLowerCase();
    return leftText.localeCompare(rightText) * sortDirection;
  }

  private toObjectIdOrThrow(value: string, fieldName: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }

    return new Types.ObjectId(value);
  }

  private toObjectIdValue(value: Types.ObjectId | string): Types.ObjectId {
    return value instanceof Types.ObjectId ? value : new Types.ObjectId(value);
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
