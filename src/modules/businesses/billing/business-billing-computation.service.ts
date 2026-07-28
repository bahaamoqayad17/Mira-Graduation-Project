import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Business,
  BusinessDocument,
  BusinessInvoice,
  BusinessInvoiceDocument,
  BusinessPaymentAttempt,
  BusinessPaymentAttemptDocument,
  BusinessBillingUsageEvent,
  BusinessBillingUsageEventDocument,
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from '../schemas';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import { User, UserDocument } from '../../users/schemas/user.schema';

const BILLABLE_SUBSCRIPTION_STATUSES = [
  'active',
  'trialing',
  'paid',
  'unpaid',
  'past_due',
] as const;

type ProviderInvoiceBreakdown = {
  memberId?: string | null;
  providerName: string;
  billableBookings: number;
  seatChargeUsd: number;
  usageChargeUsd: number;
  totalAmountUsd: number;
};

@Injectable()
export class BusinessBillingComputationService {
  private readonly logger = new Logger(BusinessBillingComputationService.name);

  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
    @InjectModel(BusinessBillingUsageEvent.name)
    private readonly usageEventModel: Model<BusinessBillingUsageEventDocument>,
    @InjectModel(BusinessInvoice.name)
    private readonly invoiceModel: Model<BusinessInvoiceDocument>,
    @InjectModel(BusinessPaymentAttempt.name)
    private readonly paymentAttemptModel: Model<BusinessPaymentAttemptDocument>,
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async generateDueInvoices(asOf: Date = new Date()): Promise<{
    scanned: number;
    created: number;
    advanced: number;
    skipped: number;
    invoices: string[];
  }> {
    const subscriptions = await this.subscriptionModel
      .find({
        status: { $in: [...BILLABLE_SUBSCRIPTION_STATUSES] },
        currentPeriodEnd: { $lte: asOf },
      })
      .sort({ currentPeriodEnd: 1, _id: 1 })
      .exec();

    let created = 0;
    let advanced = 0;
    let skipped = 0;
    const invoices: string[] = [];

    for (const subscription of subscriptions) {
      let currentSubscription: BusinessSubscriptionDocument | null =
        subscription;

      while (
        currentSubscription?.currentPeriodEnd &&
        currentSubscription.currentPeriodEnd <= asOf
      ) {
        const result = await this.generateInvoiceForSubscription(
          currentSubscription,
          asOf,
        );
        if (result.created) {
          created += 1;
          invoices.push(String(result.invoice._id));
        } else {
          skipped += 1;
        }
        if (result.advancedSubscription) {
          advanced += 1;
          currentSubscription = await this.subscriptionModel
            .findById(currentSubscription._id)
            .exec();
          continue;
        }
        break;
      }
    }

    return {
      scanned: subscriptions.length,
      created,
      advanced,
      skipped,
      invoices,
    };
  }

  async generateInvoiceForBusiness(
    businessId: string | Types.ObjectId,
    asOf: Date = new Date(),
  ): Promise<{
    created: boolean;
    advancedSubscription: boolean;
    invoice: BusinessInvoiceDocument;
  }> {
    const businessObjectId =
      typeof businessId === 'string'
        ? new Types.ObjectId(businessId)
        : businessId;

    const subscription = await this.subscriptionModel
      .findOne({
        business: businessObjectId,
        status: { $in: [...BILLABLE_SUBSCRIPTION_STATUSES] },
      })
      .sort({ currentPeriodStart: -1, createdAt: -1 })
      .exec();

    if (!subscription) {
      throw new Error(
        `No billable subscription found for business ${businessId}`,
      );
    }

    return this.generateInvoiceForSubscription(subscription, asOf);
  }

  async generateInvoiceForSubscription(
    subscription: BusinessSubscriptionDocument | string | Types.ObjectId,
    asOf: Date = new Date(),
  ): Promise<{
    created: boolean;
    advancedSubscription: boolean;
    invoice: BusinessInvoiceDocument;
  }> {
    const subscriptionDoc =
      typeof subscription === 'string' || subscription instanceof Types.ObjectId
        ? await this.subscriptionModel.findById(subscription).exec()
        : subscription;

    if (!subscriptionDoc) {
      throw new Error('Subscription not found');
    }

    const periodStart =
      subscriptionDoc.currentPeriodStart ??
      this.resolveFallbackPeriodStart(subscriptionDoc);
    const periodEnd =
      subscriptionDoc.currentPeriodEnd ?? this.addOneMonth(periodStart);

    if (periodEnd > asOf) {
      const existing = await this.invoiceModel
        .findOne({
          subscription: subscriptionDoc._id,
          periodStart,
          periodEnd,
        })
        .exec();
      if (existing) {
        return {
          created: false,
          advancedSubscription: false,
          invoice: existing,
        };
      }
      throw new Error(
        `Subscription ${subscriptionDoc._id.toString()} billing period has not closed yet`,
      );
    }

    const existing = await this.invoiceModel
      .findOne({
        subscription: subscriptionDoc._id,
        periodStart,
        periodEnd,
      })
      .exec();

    if (existing) {
      const advancedSubscription = await this.advanceSubscriptionPeriodIfNeeded(
        subscriptionDoc,
        periodStart,
        periodEnd,
      );
      return {
        created: false,
        advancedSubscription,
        invoice: existing,
      };
    }

    const invoicePayload = await this.buildInvoicePayload(
      subscriptionDoc,
      periodStart,
      periodEnd,
    );
    const invoice = await this.invoiceModel.create(invoicePayload);
    const advancedSubscription = await this.advanceSubscriptionPeriodIfNeeded(
      subscriptionDoc,
      periodStart,
      periodEnd,
    );

    await this.paymentAttemptModel
      .deleteMany({ businessInvoice: invoice._id, attemptNumber: { $lte: 0 } })
      .exec();

    return {
      created: true,
      advancedSubscription,
      invoice,
    };
  }

  async getProjectedBillingSummary(
    businessId: string | Types.ObjectId,
    asOf: Date = new Date(),
  ): Promise<{
    businessId: string;
    subscriptionId: string;
    periodStart: Date;
    periodEnd: Date;
    servicePeriodStart: Date;
    servicePeriodEnd: Date;
    usagePeriodStart: Date;
    usagePeriodEnd: Date;
    billingMonthKey: string;
    summary: BusinessInvoiceDocument['summary'];
    providerBreakdown: ProviderInvoiceBreakdown[];
  }> {
    const businessObjectId =
      typeof businessId === 'string'
        ? new Types.ObjectId(businessId)
        : businessId;
    const subscription = await this.subscriptionModel
      .findOne({
        business: businessObjectId,
        status: { $in: [...BILLABLE_SUBSCRIPTION_STATUSES] },
      })
      .sort({ currentPeriodStart: -1, createdAt: -1 })
      .exec();

    if (!subscription) {
      throw new Error(
        `No billable subscription found for business ${businessId}`,
      );
    }

    const periodStart =
      subscription.currentPeriodStart ??
      this.resolveFallbackPeriodStart(subscription);
    const periodEnd =
      subscription.currentPeriodEnd ?? this.addOneMonth(periodStart);
    const payload = await this.buildInvoicePayload(
      subscription,
      periodStart,
      periodEnd,
    );

    return {
      businessId: String(subscription.business),
      subscriptionId: String(subscription._id),
      periodStart,
      periodEnd,
      servicePeriodStart: payload.servicePeriodStart!,
      servicePeriodEnd: payload.servicePeriodEnd!,
      usagePeriodStart: payload.usagePeriodStart!,
      usagePeriodEnd: payload.usagePeriodEnd!,
      billingMonthKey: payload.billingMonthKey!,
      summary: payload.summary!,
      providerBreakdown: payload.providerBreakdown!,
    };
  }

  private async buildInvoicePayload(
    subscription: BusinessSubscriptionDocument,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<Partial<BusinessInvoiceDocument>> {
    const usagePeriodStart = new Date(periodStart);
    const usagePeriodEnd = new Date(periodEnd);
    const servicePeriodStart = new Date(periodEnd);
    const servicePeriodEnd = this.addOneMonth(servicePeriodStart);

    const business = await this.businessModel
      .findById(subscription.business)
      .select('name')
      .lean()
      .exec();

    if (!business) {
      throw new Error(
        `Business ${subscription.business.toString()} not found for invoice generation`,
      );
    }

    const [members, usageEvents] = await Promise.all([
      this.memberModel
        .find({
          business: subscription.business,
          status: 'active',
          isBookableProvider: true,
        })
        .select('user providerDisplayName')
        .lean()
        .exec(),
      this.usageEventModel
        .find({
          business: subscription.business,
          billable: true,
          occurredAt: { $gte: periodStart, $lt: periodEnd },
        })
        .sort({ occurredAt: 1, _id: 1 })
        .lean()
        .exec(),
    ]);

    const activeProviderIds = Array.from(
      new Set(members.map((member: any) => String(member._id))),
    );
    const usageProviderIds = Array.from(
      new Set(
        usageEvents
          .map((event: any) => (event.provider ? String(event.provider) : null))
          .filter((value: string | null): value is string => Boolean(value)),
      ),
    );

    const linkedUserIds = Array.from(
      new Set(
        members
          .map((member: any) => (member.user ? String(member.user) : null))
          .filter((value: string | null): value is string => Boolean(value)),
      ),
    );

    const users = linkedUserIds.length
      ? await this.userModel
          .find({
            _id: { $in: linkedUserIds.map((id) => new Types.ObjectId(id)) },
          })
          .select('name')
          .lean()
          .exec()
      : [];

    const userMap = new Map(
      users.map((user: any) => [String(user._id), user.name ?? null]),
    );
    const memberMap = new Map(
      members.map((member: any) => [String(member._id), member]),
    );

    const providerSeatAmountUsd =
      this.resolveProviderSeatAmountUsd(subscription);
    const bookingUsageAmountUsd = this.resolveUsageAmountUsd(subscription);
    const baseChargeUsd = this.resolveBaseAmountUsd(subscription);

    const usageByProvider = new Map<
      string,
      {
        providerName: string;
        billableBookings: number;
        usageChargeUsd: number;
      }
    >();

    for (const event of usageEvents as any[]) {
      const key = event.provider ? String(event.provider) : '__unassigned__';
      const member = event.provider
        ? memberMap.get(String(event.provider))
        : null;
      const providerName =
        event.providerNameSnapshot ??
        member?.providerDisplayName ??
        (member?.user ? userMap.get(String(member.user)) : null) ??
        'Unassigned Provider';

      const current = usageByProvider.get(key) ?? {
        providerName,
        billableBookings: 0,
        usageChargeUsd: 0,
      };
      current.billableBookings += 1;
      current.usageChargeUsd += bookingUsageAmountUsd;
      usageByProvider.set(key, current);
    }

    const providerBreakdown: ProviderInvoiceBreakdown[] = [];
    for (const member of members as any[]) {
      const providerMemberId = String(member._id);
      const usage = usageByProvider.get(providerMemberId);
      const providerName =
        member.providerDisplayName ??
        (member.user ? userMap.get(String(member.user)) : null) ??
        'Unnamed Provider';
      providerBreakdown.push({
        memberId: providerMemberId,
        providerName,
        billableBookings: usage?.billableBookings ?? 0,
        seatChargeUsd: providerSeatAmountUsd,
        usageChargeUsd: usage?.usageChargeUsd ?? 0,
        totalAmountUsd: providerSeatAmountUsd + (usage?.usageChargeUsd ?? 0),
      });
      usageByProvider.delete(providerMemberId);
    }

    for (const [providerMemberId, usage] of usageByProvider.entries()) {
      providerBreakdown.push({
        memberId: null,
        providerName: usage.providerName,
        billableBookings: usage.billableBookings,
        seatChargeUsd: 0,
        usageChargeUsd: usage.usageChargeUsd,
        totalAmountUsd: usage.usageChargeUsd,
      });
    }

    providerBreakdown.sort((left, right) =>
      left.providerName.localeCompare(right.providerName),
    );

    const providerSeatChargeUsd = this.roundUsd(
      providerSeatAmountUsd * members.length,
    );
    const usageChargeUsd = this.roundUsd(
      usageEvents.length * bookingUsageAmountUsd,
    );
    const subtotalUsd = this.roundUsd(
      baseChargeUsd + providerSeatChargeUsd + usageChargeUsd,
    );
    const totalUsd = subtotalUsd;

    return {
      business: subscription.business,
      subscription: subscription._id,
      periodStart,
      periodEnd,
      invoiceType: 'recurring',
      servicePeriodStart,
      servicePeriodEnd,
      usagePeriodStart,
      usagePeriodEnd,
      billingMonthKey: this.toBillingMonthKey(servicePeriodStart),
      currency: this.resolveCurrency(subscription),
      seatSnapshot: {
        billableProvidersCount: members.length,
        providerSeatAmountUsd,
        providerSeatChargeUsd,
        countedMemberIds: members.map((member: any) => String(member._id)),
      },
      usageSnapshot: {
        billableBookingsCount: usageEvents.length,
        usageAmountPerBookingUsd: bookingUsageAmountUsd,
        usageAmountUsd: usageChargeUsd,
        countedUsageEventIds: usageEvents.map((event: any) =>
          String(event._id),
        ),
      },
      totals: {
        baseChargeUsd,
        providerSeatChargeUsd,
        usageChargeUsd,
        subtotalUsd,
        totalUsd,
      },
      status: 'finalized',
      dueAt: servicePeriodStart,
      finalizedAt: new Date(),
      payment: {
        retryCount: 0,
      },
      summary: {
        billableProvidersCount: members.length,
        billableBookingsCount: usageEvents.length,
        providerSeatAmountUsd,
        bookingUsageAmountUsd,
        baseChargeUsd,
        providerSeatChargeUsd,
        usageChargeUsd,
        totalUsd,
      },
      providerBreakdown,
      metadata: {
        source: 'local_billing_cycle',
        businessName: business.name ?? 'Unknown business',
        servicePeriodStart: servicePeriodStart.toISOString(),
        servicePeriodEnd: servicePeriodEnd.toISOString(),
        usagePeriodStart: usagePeriodStart.toISOString(),
        usagePeriodEnd: usagePeriodEnd.toISOString(),
      },
    };
  }

  private async advanceSubscriptionPeriodIfNeeded(
    subscription: BusinessSubscriptionDocument,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<boolean> {
    const nextPeriodStart = new Date(periodEnd);
    const nextPeriodEnd = this.addOneMonth(nextPeriodStart);

    const result = await this.subscriptionModel
      .updateOne(
        {
          _id: subscription._id,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
        },
        {
          $set: {
            currentPeriodStart: nextPeriodStart,
            currentPeriodEnd: nextPeriodEnd,
          },
        },
      )
      .exec();

    return (result.modifiedCount ?? 0) > 0;
  }

  private resolveBaseAmountUsd(
    subscription: BusinessSubscriptionDocument,
  ): number {
    if (typeof subscription.baseMonthlyFeeUsd === 'number') {
      return this.roundUsd(subscription.baseMonthlyFeeUsd);
    }

    return this.roundUsd(
      Number(subscription.planSnapshot?.baseAmountCents ?? 5000) / 100,
    );
  }

  private resolveProviderSeatAmountUsd(
    subscription: BusinessSubscriptionDocument,
  ): number {
    void subscription;
    return 0;
  }

  private resolveUsageAmountUsd(
    subscription: BusinessSubscriptionDocument,
  ): number {
    const cents =
      subscription.planSnapshot?.confirmedBookingUsageAmountCents ?? 75;
    return this.roundUsd(Number(cents) / 100);
  }

  private resolveCurrency(subscription: BusinessSubscriptionDocument): string {
    return String(subscription.planSnapshot?.currency ?? 'USD').toUpperCase();
  }

  private resolveFallbackPeriodStart(
    subscription: BusinessSubscriptionDocument,
  ): Date {
    const createdAt = (subscription as any).createdAt;
    return createdAt instanceof Date ? createdAt : new Date();
  }

  private addOneMonth(date: Date): Date {
    const next = new Date(date);
    next.setMonth(next.getMonth() + 1);
    return next;
  }

  private toBillingMonthKey(date: Date): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }

  private roundUsd(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
