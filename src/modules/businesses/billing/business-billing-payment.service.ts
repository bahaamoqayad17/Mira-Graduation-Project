import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import Stripe from 'stripe';
import { StripeService } from '../../../integrations/stripe/stripe.service';
import { TwilioService } from '../../../integrations/twilio/twilio.service';
import {
  Business,
  BusinessDocument,
  BusinessInvoice,
  BusinessInvoiceDocument,
  BusinessPaymentAttempt,
  BusinessPaymentAttemptDocument,
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from '../schemas';
import { BusinessBillingComputationService } from './business-billing-computation.service';
import {
  MIRA_CENTRAL_DEFAULT_SMS_NUMBER,
  MIRA_CENTRAL_SMS_NUMBER_ENV_KEY,
} from '../../../shared/constants/mira-central.constants';

type InvoiceChargeResult = {
  success: boolean;
  invoiceId: string;
  invoiceStatus: string;
  invoiceType?: string;
  paymentAttemptId?: string;
  paymentIntentId?: string;
  paymentLinkUrl?: string;
  failureMessage?: string;
  retryCount?: number;
  nextRetryAt?: string | null;
};

type BillingCollectionRunResult = {
  autoCharged: number;
  failedCharges: number;
  createdPaymentLinks: number;
  smsRemindersSent: number;
  suspendedBusinesses: number;
};

const RETRY_DAY_OFFSETS = [2, 7] as const;
const SUSPEND_AFTER_DUE_DAYS = 10;

@Injectable()
export class BusinessBillingPaymentService {
  private readonly logger = new Logger(BusinessBillingPaymentService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly stripeService: StripeService,
    private readonly twilioService: TwilioService,
    private readonly computationService: BusinessBillingComputationService,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
    @InjectModel(BusinessInvoice.name)
    private readonly invoiceModel: Model<BusinessInvoiceDocument>,
    @InjectModel(BusinessPaymentAttempt.name)
    private readonly paymentAttemptModel: Model<BusinessPaymentAttemptDocument>,
  ) {}

  async getBillingSummary(businessId: Types.ObjectId) {
    const [business, subscription, openInvoices, latestInvoices] =
      await Promise.all([
        this.businessModel
          .findById(businessId)
          .select(
            'name status miraStatus isActive activePlan activeSubscription mobile_number billing timezone currency',
          )
          .lean()
          .exec(),
        this.subscriptionModel
          .findOne({ business: businessId })
          .sort({ createdAt: -1 })
          .lean()
          .exec(),
        this.invoiceModel
          .find({
            business: businessId,
            status: { $in: ['finalized', 'payment_pending', 'payment_failed'] },
          })
          .sort({ dueAt: 1, createdAt: 1 })
          .lean()
          .exec(),
        this.invoiceModel
          .find({ business: businessId })
          .sort({ periodStart: -1, createdAt: -1 })
          .limit(6)
          .lean()
          .exec(),
      ]);

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    let projected: Awaited<
      ReturnType<
        BusinessBillingComputationService['getProjectedBillingSummary']
      >
    > | null = null;

    try {
      projected =
        await this.computationService.getProjectedBillingSummary(businessId);
    } catch {
      projected = null;
    }

    const openBalanceUsd = this.roundUsd(
      openInvoices.reduce(
        (sum: number, invoice: any) =>
          sum + Number(invoice.totals?.totalUsd ?? 0),
        0,
      ),
    );

    return {
      business: {
        id: String(business._id),
        name: business.name,
        status: business.status,
        miraStatus: business.miraStatus ?? null,
        isActive: business.isActive === true,
        timezone: business.timezone ?? 'America/New_York',
        currency: business.currency ?? 'USD',
      },
      subscription: subscription
        ? {
            id: String(subscription._id),
            status: subscription.status,
            currentPeriodStart: this.toIsoOrNull(
              subscription.currentPeriodStart,
            ),
            currentPeriodEnd: this.toIsoOrNull(subscription.currentPeriodEnd),
            autoChargeReady:
              Boolean(
                subscription.stripe?.customerId &&
                subscription.stripe?.paymentMethodId,
              ) ||
              Boolean(
                business.billing?.stripeCustomerId &&
                business.billing?.defaultPaymentMethodId,
              ),
            planSnapshot: subscription.planSnapshot
              ? {
                  code: subscription.planSnapshot.code,
                  name: subscription.planSnapshot.name,
                  baseAmountCents: subscription.planSnapshot.baseAmountCents,
                  providerSeatAmountCents:
                    subscription.planSnapshot.providerSeatAmountCents ?? null,
                  confirmedBookingUsageAmountCents:
                    subscription.planSnapshot.confirmedBookingUsageAmountCents,
                  currency: subscription.planSnapshot.currency,
                  interval: subscription.planSnapshot.interval,
                }
              : null,
          }
        : null,
      openInvoices: {
        count: openInvoices.length,
        totalUsd: openBalanceUsd,
      },
      currentPeriodProjection: projected
        ? {
            billingMonthKey: projected.billingMonthKey,
            periodStart: projected.periodStart.toISOString(),
            periodEnd: projected.periodEnd.toISOString(),
            servicePeriodStart: projected.servicePeriodStart.toISOString(),
            servicePeriodEnd: projected.servicePeriodEnd.toISOString(),
            usagePeriodStart: projected.usagePeriodStart.toISOString(),
            usagePeriodEnd: projected.usagePeriodEnd.toISOString(),
            summary: projected.summary,
            providerBreakdown: projected.providerBreakdown,
          }
        : null,
      latestInvoices: latestInvoices.map((invoice: any) =>
        this.mapInvoiceSummary(invoice),
      ),
    };
  }

  async listInvoices(
    businessId: Types.ObjectId,
    statuses?: string[],
  ): Promise<any[]> {
    const match: Record<string, unknown> = { business: businessId };
    if (statuses?.length) {
      match.status = { $in: statuses };
    }

    const invoices = await this.invoiceModel
      .find(match)
      .sort({ periodStart: -1, createdAt: -1 })
      .lean()
      .exec();

    return invoices.map((invoice: any) => this.mapInvoiceSummary(invoice));
  }

  async getInvoiceDetail(
    businessId: Types.ObjectId,
    invoiceId: string,
  ): Promise<any> {
    const invoice = await this.requireInvoiceForBusiness(businessId, invoiceId);
    const attempts = await this.paymentAttemptModel
      .find({ businessInvoice: invoice._id })
      .sort({ attemptedAt: -1, createdAt: -1 })
      .lean()
      .exec();

    return {
      ...this.mapInvoiceSummary(invoice),
      seatSnapshot: invoice.seatSnapshot,
      usageSnapshot: invoice.usageSnapshot,
      summary: invoice.summary,
      providerBreakdown: invoice.providerBreakdown ?? [],
      payment: {
        attemptedAt: this.toIsoOrNull(invoice.payment?.attemptedAt),
        failedAt: this.toIsoOrNull(invoice.payment?.failedAt),
        lastFailureCode: invoice.payment?.lastFailureCode ?? null,
        lastFailureMessage: invoice.payment?.lastFailureMessage ?? null,
        retryCount: Number(invoice.payment?.retryCount ?? 0),
        nextRetryAt: this.toIsoOrNull(invoice.payment?.nextRetryAt),
      },
      attempts: attempts.map((attempt: any) => ({
        id: String(attempt._id),
        attemptNumber: attempt.attemptNumber,
        status: attempt.status,
        amountUsd: Number(attempt.amountUsd ?? 0),
        currency: attempt.currency ?? 'USD',
        paymentIntentId: attempt.stripe?.paymentIntentId ?? null,
        paymentMethodId: attempt.stripe?.paymentMethodId ?? null,
        failureCode: attempt.failureCode ?? null,
        failureMessage: attempt.failureMessage ?? null,
        attemptedAt: this.toIsoOrNull(attempt.attemptedAt),
        completedAt: this.toIsoOrNull(attempt.completedAt),
      })),
    };
  }

  async ensureActivationInvoiceCharge(params: {
    businessId: Types.ObjectId;
    subscriptionId: Types.ObjectId;
    periodStart: Date;
    periodEnd: Date;
    amountUsd?: number;
    currency?: string;
    customerId?: string;
    paymentMethodId?: string;
  }): Promise<{
    invoice: BusinessInvoiceDocument;
    charge: InvoiceChargeResult;
  }> {
    const invoice = await this.createOrGetActivationInvoice({
      businessId: params.businessId,
      subscriptionId: params.subscriptionId,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      amountUsd: params.amountUsd ?? 50,
      currency: params.currency ?? 'USD',
      customerId: params.customerId,
      paymentMethodId: params.paymentMethodId,
    });

    if (invoice.status === 'paid') {
      return {
        invoice,
        charge: {
          success: true,
          invoiceId: String(invoice._id),
          invoiceStatus: invoice.status,
          invoiceType: invoice.invoiceType ?? 'recurring',
          paymentIntentId: invoice.stripe?.paymentIntentId,
        },
      };
    }

    const charge = await this.attemptAutoChargeForInvoice(invoice._id, {
      businessId: params.businessId,
      trigger: 'activation',
    });

    const refreshedInvoice = await this.requireInvoiceById(invoice._id);
    return {
      invoice: refreshedInvoice,
      charge,
    };
  }

  async createManualPaymentLinkForInvoice(
    businessId: Types.ObjectId,
    invoiceId: string,
    options?: { forceNew?: boolean; markSentAt?: boolean },
  ): Promise<{
    invoiceId: string;
    status: string;
    paymentLinkUrl: string;
    paymentLinkExpiresAt: string | null;
  }> {
    const invoice = await this.requireInvoiceForBusiness(businessId, invoiceId);
    if (invoice.status === 'paid') {
      throw new BadRequestException('Invoice is already paid');
    }
    if (invoice.status === 'void' || invoice.status === 'credited') {
      throw new BadRequestException(
        `Invoice cannot be paid while status is ${invoice.status}`,
      );
    }

    const existingLink = invoice.manualPayment?.paymentLinkUrl?.trim();
    const existingExpiry = invoice.manualPayment?.paymentLinkExpiresAt;
    const now = new Date();
    if (
      !options?.forceNew &&
      existingLink &&
      existingExpiry &&
      existingExpiry.getTime() > now.getTime()
    ) {
      return {
        invoiceId: String(invoice._id),
        status: invoice.status,
        paymentLinkUrl: existingLink,
        paymentLinkExpiresAt: existingExpiry.toISOString(),
      };
    }

    const { business, subscription } = await this.loadBillingContext(invoice);
    const customerId =
      invoice.stripe?.customerId ??
      subscription?.stripe?.customerId ??
      business.billing?.stripeCustomerId;

    const amountCents = this.toCents(invoice.totals?.totalUsd ?? 0);
    if (amountCents <= 0) {
      throw new BadRequestException(
        'Cannot create a payment link for a zero-amount invoice',
      );
    }

    const publicAppBaseUrl =
      this.configService.get<string>('PUBLIC_APP_BASE_URL')?.trim() ||
      'https://textmira.com';
    const successBaseUrl =
      this.configService
        .get<string>('BUSINESS_BILLING_CHECKOUT_SUCCESS_URL')
        ?.trim() || `${publicAppBaseUrl.replace(/\/+$/, '')}/billing`;
    const cancelBaseUrl =
      this.configService
        .get<string>('BUSINESS_BILLING_CHECKOUT_CANCEL_URL')
        ?.trim() || `${publicAppBaseUrl.replace(/\/+$/, '')}/billing`;
    const successUrl = this.buildCheckoutReturnUrl(successBaseUrl, {
      invoiceId: String(invoice._id),
      payment: 'success',
      sessionIdPlaceholder: true,
    });
    const cancelUrl = this.buildCheckoutReturnUrl(cancelBaseUrl, {
      invoiceId: String(invoice._id),
      payment: 'cancelled',
    });

    const checkout = await this.stripeService.createCheckoutSession({
      amountCents,
      currency: invoice.currency || 'USD',
      customerId,
      successUrl,
      cancelUrl,
      setupFutureUsage: 'off_session',
      itemName: `Mira invoice ${invoice.billingMonthKey}`,
      itemDescription: `${this.describeInvoiceForHumans(invoice)} for ${business.name}`,
      metadata: {
        flow: 'business_invoice_payment',
        businessInvoiceId: String(invoice._id),
        businessId: String(invoice.business),
        subscriptionId: invoice.subscription
          ? String(invoice.subscription)
          : subscription
            ? String(subscription._id)
            : '',
        billingMonthKey: invoice.billingMonthKey,
      },
    });

    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    await this.invoiceModel
      .updateOne(
        { _id: invoice._id },
        {
          $set: {
            status: 'payment_pending',
            'manualPayment.paymentLinkUrl': checkout.url,
            'manualPayment.paymentLinkExpiresAt': expiresAt,
            ...(options?.markSentAt ? { 'manualPayment.lastSentAt': now } : {}),
          },
        },
      )
      .exec();

    return {
      invoiceId: String(invoice._id),
      status: 'payment_pending',
      paymentLinkUrl: checkout.url,
      paymentLinkExpiresAt: expiresAt.toISOString(),
    };
  }

  async attemptAutoChargeForInvoice(
    invoiceId: string | Types.ObjectId,
    options?: {
      businessId?: Types.ObjectId;
      trigger?:
        | 'activation'
        | 'manual'
        | 'scheduled'
        | 'invoice_created'
        | 'webhook_repair';
    },
  ): Promise<InvoiceChargeResult> {
    const invoice = await this.requireInvoiceById(invoiceId);
    if (
      options?.businessId &&
      String(invoice.business) !== String(options.businessId)
    ) {
      throw new NotFoundException('Invoice not found');
    }

    if (invoice.status === 'paid') {
      return {
        success: true,
        invoiceId: String(invoice._id),
        invoiceStatus: invoice.status,
        invoiceType: invoice.invoiceType ?? 'recurring',
      };
    }

    if (invoice.status === 'void' || invoice.status === 'credited') {
      throw new BadRequestException(
        `Invoice cannot be charged while status is ${invoice.status}`,
      );
    }

    const { business, subscription } = await this.loadBillingContext(invoice);
    const customerId =
      subscription?.stripe?.customerId ?? business.billing?.stripeCustomerId;
    const paymentMethodId =
      subscription?.stripe?.paymentMethodId ??
      business.billing?.defaultPaymentMethodId;

    if (!customerId || !paymentMethodId) {
      const paymentLink = await this.createManualPaymentLinkForInvoice(
        invoice.business as Types.ObjectId,
        String(invoice._id),
      );
      await this.markInvoicePaymentFailure(invoice, {
        business,
        subscription,
        failureCode: 'missing_saved_card',
        failureMessage:
          'No saved payment method is available for automatic charging.',
        nextRetryAt: null,
      });
      return {
        success: false,
        invoiceId: String(invoice._id),
        invoiceStatus: 'payment_failed',
        invoiceType: invoice.invoiceType ?? 'recurring',
        paymentLinkUrl: paymentLink.paymentLinkUrl,
        failureMessage:
          'No saved payment method is available for automatic charging.',
        retryCount: Number((invoice.payment?.retryCount ?? 0) + 1),
        nextRetryAt: null,
      };
    }

    const amountCents = this.toCents(invoice.totals?.totalUsd ?? 0);
    const attemptNumber = (await this.nextAttemptNumber(invoice._id)) + 1;

    const paymentAttempt = await this.paymentAttemptModel.create({
      businessInvoice: invoice._id,
      business: invoice.business,
      subscription: invoice.subscription ?? subscription?._id ?? undefined,
      provider: 'stripe',
      attemptNumber,
      status: 'pending',
      trigger: options?.trigger ?? 'manual',
      amountUsd: Number(invoice.totals?.totalUsd ?? 0),
      currency: invoice.currency || 'USD',
      stripe: {
        customerId,
        paymentMethodId,
      },
      attemptedAt: new Date(),
    });

    try {
      const charged = await this.stripeService.chargeSavedCard({
        amountCents,
        currency: invoice.currency || 'USD',
        customerId,
        paymentMethodId,
        metadata: {
          flow: 'business_invoice_autocharge',
          businessInvoiceId: String(invoice._id),
          businessId: String(invoice.business),
          subscriptionId:
            invoice.subscription?.toString() ??
            subscription?._id.toString() ??
            '',
          paymentAttemptId: String(paymentAttempt._id),
          trigger: options?.trigger ?? 'manual',
        },
        description: `${this.describeInvoiceForHumans(invoice)} for ${business.name}`,
      });

      await this.paymentAttemptModel
        .updateOne(
          { _id: paymentAttempt._id },
          {
            $set: {
              status: charged.succeeded ? 'succeeded' : 'failed',
              completedAt: new Date(),
              'stripe.paymentIntentId': charged.paymentIntentId,
            },
          },
        )
        .exec();

      if (!charged.succeeded) {
        const failureMessage = 'Saved-card charge was not completed.';
        const nextRetryAt = this.computeNextRetryAt(attemptNumber, new Date());
        const paymentLink = await this.createManualPaymentLinkForInvoice(
          invoice.business as Types.ObjectId,
          String(invoice._id),
        );
        await this.markInvoicePaymentFailure(invoice, {
          business,
          subscription,
          failureCode: 'charge_not_succeeded',
          failureMessage,
          nextRetryAt,
        });
        return {
          success: false,
          invoiceId: String(invoice._id),
          invoiceStatus: 'payment_failed',
          invoiceType: invoice.invoiceType ?? 'recurring',
          paymentAttemptId: String(paymentAttempt._id),
          paymentIntentId: charged.paymentIntentId,
          paymentLinkUrl: paymentLink.paymentLinkUrl,
          failureMessage,
          retryCount: attemptNumber,
          nextRetryAt: nextRetryAt?.toISOString() ?? null,
        };
      }

      await this.markInvoicePaid(invoice, {
        business,
        subscription,
        paymentIntentId: charged.paymentIntentId,
        paymentMethodId,
        customerId,
      });

      return {
        success: true,
        invoiceId: String(invoice._id),
        invoiceStatus: 'paid',
        invoiceType: invoice.invoiceType ?? 'recurring',
        paymentAttemptId: String(paymentAttempt._id),
        paymentIntentId: charged.paymentIntentId,
      };
    } catch (error) {
      const failureMessage = this.describeError(error);
      const nextRetryAt = this.computeNextRetryAt(attemptNumber, new Date());

      await this.paymentAttemptModel
        .updateOne(
          { _id: paymentAttempt._id },
          {
            $set: {
              status: 'failed',
              failureCode: 'stripe_charge_failed',
              failureMessage,
              completedAt: new Date(),
            },
          },
        )
        .exec();

      const paymentLink = await this.createManualPaymentLinkForInvoice(
        invoice.business as Types.ObjectId,
        String(invoice._id),
      );
      await this.markInvoicePaymentFailure(invoice, {
        business,
        subscription,
        failureCode: 'stripe_charge_failed',
        failureMessage,
        nextRetryAt,
      });

      return {
        success: false,
        invoiceId: String(invoice._id),
        invoiceStatus: 'payment_failed',
        invoiceType: invoice.invoiceType ?? 'recurring',
        paymentAttemptId: String(paymentAttempt._id),
        paymentLinkUrl: paymentLink.paymentLinkUrl,
        failureMessage,
        retryCount: attemptNumber,
        nextRetryAt: nextRetryAt?.toISOString() ?? null,
      };
    }
  }

  async runCollectionCycle(
    now: Date = new Date(),
  ): Promise<BillingCollectionRunResult> {
    const result: BillingCollectionRunResult = {
      autoCharged: 0,
      failedCharges: 0,
      createdPaymentLinks: 0,
      smsRemindersSent: 0,
      suspendedBusinesses: 0,
    };

    const dueInvoices = await this.invoiceModel
      .find({
        status: { $in: ['finalized', 'payment_pending', 'payment_failed'] },
        dueAt: { $lte: now },
        $or: [
          { 'payment.attemptedAt': { $exists: false } },
          { 'payment.nextRetryAt': { $lte: now } },
        ],
      })
      .sort({ dueAt: 1, createdAt: 1 })
      .exec();

    for (const invoice of dueInvoices) {
      const charge = await this.attemptAutoChargeForInvoice(invoice._id, {
        trigger: 'scheduled',
      });
      if (charge.success) {
        result.autoCharged += 1;
      } else {
        result.failedCharges += 1;
        if (charge.paymentLinkUrl) {
          result.createdPaymentLinks += 1;
        }
      }
    }

    const reminderInvoices = await this.invoiceModel
      .find({
        status: { $in: ['finalized', 'payment_pending', 'payment_failed'] },
        dueAt: { $lte: now },
      })
      .sort({ dueAt: 1, createdAt: 1 })
      .exec();

    for (const invoice of reminderInvoices) {
      const sent = await this.maybeSendReminderSms(invoice, now);
      if (sent) {
        result.smsRemindersSent += 1;
      }
    }

    const suspendCutoff = this.addDays(now, -SUSPEND_AFTER_DUE_DAYS);
    const overdueInvoices = await this.invoiceModel
      .find({
        status: { $in: ['finalized', 'payment_pending', 'payment_failed'] },
        dueAt: { $lte: suspendCutoff },
      })
      .select('business subscription dueAt')
      .lean()
      .exec();

    const businessIdsToSuspend = Array.from(
      new Set(overdueInvoices.map((invoice: any) => String(invoice.business))),
    );

    for (const businessId of businessIdsToSuspend) {
      const suspended = await this.suspendBusinessForNonPayment(businessId);
      if (suspended) {
        result.suspendedBusinesses += 1;
      }
    }

    return result;
  }

  async handleInvoiceCheckoutSessionPaid(
    session: Stripe.Checkout.Session,
    eventId?: string,
  ): Promise<void> {
    const invoiceId = session.metadata?.businessInvoiceId;
    if (!invoiceId || !Types.ObjectId.isValid(invoiceId)) {
      return;
    }

    const invoice = await this.requireInvoiceById(invoiceId);
    if (invoice.status === 'paid') {
      return;
    }

    const { business, subscription } = await this.loadBillingContext(invoice);
    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : undefined;
    const customerId =
      typeof session.customer === 'string'
        ? session.customer
        : (invoice.stripe?.customerId ??
          subscription?.stripe?.customerId ??
          business.billing?.stripeCustomerId);

    let paymentMethodId =
      invoice.stripe?.paymentMethodId ??
      subscription?.stripe?.paymentMethodId ??
      business.billing?.defaultPaymentMethodId;

    if (paymentIntentId) {
      try {
        const paymentIntent =
          await this.stripeService.retrievePaymentIntent(paymentIntentId);
        paymentMethodId = paymentIntent.paymentMethodId ?? paymentMethodId;
      } catch (error) {
        this.logger.warn(
          `Unable to enrich invoice payment intent ${paymentIntentId}: ${this.describeError(error)}`,
        );
      }
    }

    const attemptNumber = (await this.nextAttemptNumber(invoice._id)) + 1;
    const attempt = await this.paymentAttemptModel.create({
      businessInvoice: invoice._id,
      business: invoice.business,
      subscription: invoice.subscription ?? subscription?._id ?? undefined,
      provider: 'stripe',
      attemptNumber,
      status: 'succeeded',
      amountUsd: Number(invoice.totals?.totalUsd ?? 0),
      currency: invoice.currency || 'USD',
      stripe: {
        customerId,
        paymentIntentId,
        paymentMethodId,
        eventId,
      },
      attemptedAt: new Date(),
      completedAt: new Date(),
    });

    await this.markInvoicePaid(invoice, {
      business,
      subscription,
      customerId,
      paymentIntentId,
      paymentMethodId,
      eventId,
    });

    this.logger.log(
      `Invoice ${invoice._id.toString()} paid via checkout session ${session.id}`,
    );
    void attempt;
  }

  async handleInvoiceCheckoutSessionFailed(
    session: Stripe.Checkout.Session,
    eventId?: string,
  ): Promise<void> {
    const invoiceId = session.metadata?.businessInvoiceId;
    if (!invoiceId || !Types.ObjectId.isValid(invoiceId)) {
      return;
    }

    const invoice = await this.requireInvoiceById(invoiceId);
    if (invoice.status === 'paid') {
      return;
    }

    const { business, subscription } = await this.loadBillingContext(invoice);
    await this.markInvoicePaymentFailure(invoice, {
      business,
      subscription,
      failureCode:
        session.status === 'expired'
          ? 'checkout_session_expired'
          : 'checkout_failed',
      failureMessage:
        session.status === 'expired'
          ? 'Stripe checkout session expired before payment was completed.'
          : 'Stripe checkout session did not complete successfully.',
      nextRetryAt: this.computeNextRetryAt(
        Number(invoice.payment?.retryCount ?? 0) + 1,
        new Date(),
      ),
      eventId,
    });
  }

  async handleInvoicePaymentIntentSucceeded(
    paymentIntent: Stripe.PaymentIntent,
    eventId?: string,
  ): Promise<void> {
    if (paymentIntent.metadata?.flow !== 'business_invoice_autocharge') {
      return;
    }

    const invoiceId = paymentIntent.metadata?.businessInvoiceId;
    if (!invoiceId || !Types.ObjectId.isValid(invoiceId)) {
      return;
    }

    const invoice = await this.requireInvoiceById(invoiceId);
    if (invoice.status === 'paid') {
      return;
    }

    const { business, subscription } = await this.loadBillingContext(invoice);
    const paymentAttemptId = paymentIntent.metadata?.paymentAttemptId;
    if (paymentAttemptId && Types.ObjectId.isValid(paymentAttemptId)) {
      await this.paymentAttemptModel
        .updateOne(
          { _id: new Types.ObjectId(paymentAttemptId) },
          {
            $set: {
              status: 'succeeded',
              completedAt: new Date(),
              'stripe.paymentIntentId': paymentIntent.id,
              'stripe.eventId': eventId,
            },
          },
        )
        .exec();
    }

    await this.markInvoicePaid(invoice, {
      business,
      subscription,
      customerId:
        typeof paymentIntent.customer === 'string'
          ? paymentIntent.customer
          : undefined,
      paymentIntentId: paymentIntent.id,
      paymentMethodId:
        typeof paymentIntent.payment_method === 'string'
          ? paymentIntent.payment_method
          : paymentIntent.payment_method?.id,
      eventId,
    });
  }

  async handleInvoicePaymentIntentFailed(
    paymentIntent: Stripe.PaymentIntent,
    eventId?: string,
  ): Promise<void> {
    if (paymentIntent.metadata?.flow !== 'business_invoice_autocharge') {
      return;
    }

    const invoiceId = paymentIntent.metadata?.businessInvoiceId;
    if (!invoiceId || !Types.ObjectId.isValid(invoiceId)) {
      return;
    }

    const invoice = await this.requireInvoiceById(invoiceId);
    if (invoice.status === 'paid') {
      return;
    }

    const { business, subscription } = await this.loadBillingContext(invoice);
    const retryCount = Number(invoice.payment?.retryCount ?? 0) + 1;
    await this.markInvoicePaymentFailure(invoice, {
      business,
      subscription,
      failureCode:
        paymentIntent.last_payment_error?.code ?? 'payment_intent_failed',
      failureMessage:
        paymentIntent.last_payment_error?.message ??
        'The automatic card charge failed.',
      nextRetryAt: this.computeNextRetryAt(retryCount, new Date()),
      eventId,
    });
  }

  private async maybeSendReminderSms(
    invoice: BusinessInvoiceDocument,
    now: Date,
  ): Promise<boolean> {
    if (invoice.status === 'paid' || invoice.status === 'void') {
      return false;
    }

    const daysPastDue = Math.floor(
      (now.getTime() - new Date(invoice.dueAt).getTime()) /
        (24 * 60 * 60 * 1000),
    );
    if (daysPastDue < RETRY_DAY_OFFSETS[0]) {
      return false;
    }

    const reminderCount = Number(invoice.manualPayment?.smsReminderCount ?? 0);
    const targetOffset = RETRY_DAY_OFFSETS[reminderCount];
    if (targetOffset === undefined || daysPastDue < targetOffset) {
      return false;
    }

    const business = await this.businessModel
      .findById(invoice.business)
      .select('name mobile_number')
      .lean()
      .exec();
    if (!business?.mobile_number) {
      return false;
    }

    const paymentLink = await this.createManualPaymentLinkForInvoice(
      invoice.business as Types.ObjectId,
      String(invoice._id),
      { markSentAt: true },
    );

    const smsFrom =
      process.env[MIRA_CENTRAL_SMS_NUMBER_ENV_KEY]?.trim() ||
      MIRA_CENTRAL_DEFAULT_SMS_NUMBER;
    const body =
      `Mira billing reminder for ${business.name}: invoice ${invoice.billingMonthKey} ` +
      `for ${this.formatUsd(invoice.totals?.totalUsd ?? 0)} is still unpaid. ` +
      `Pay here: ${paymentLink.paymentLinkUrl}`;

    await this.twilioService.sendSmsViaMainAccount(
      smsFrom,
      business.mobile_number,
      body,
    );

    await this.invoiceModel
      .updateOne(
        { _id: invoice._id },
        {
          $set: {
            'manualPayment.lastSentAt': now,
            'manualPayment.smsReminderSentAt': now,
          },
          $inc: {
            'manualPayment.smsReminderCount': 1,
          },
        },
      )
      .exec();

    return true;
  }

  private async suspendBusinessForNonPayment(
    businessId: string,
  ): Promise<boolean> {
    const result = await this.businessModel
      .updateOne(
        {
          _id: new Types.ObjectId(businessId),
          status: { $ne: 'suspended' },
        },
        {
          $set: {
            status: 'suspended',
            miraStatus: 'inactive',
            isActive: false,
          },
        },
      )
      .exec();

    if ((result.modifiedCount ?? 0) === 0) {
      return false;
    }

    await this.subscriptionModel
      .updateMany(
        {
          business: new Types.ObjectId(businessId),
          status: { $ne: 'canceled' },
        },
        {
          $set: {
            status: 'past_due',
          },
        },
      )
      .exec();

    return true;
  }

  private async reactivateBusiness(
    business: BusinessDocument,
    subscription?: BusinessSubscriptionDocument | null,
  ): Promise<void> {
    await this.businessModel
      .updateOne(
        { _id: business._id },
        {
          $set: {
            status: 'active',
            miraStatus: 'active',
            isActive: true,
            ...(subscription
              ? {
                  activeSubscription: subscription._id,
                  activePlan: subscription.plan ?? undefined,
                }
              : {}),
          },
        },
      )
      .exec();

    if (subscription) {
      await this.subscriptionModel
        .updateOne(
          { _id: subscription._id },
          {
            $set: {
              status: 'active',
            },
          },
        )
        .exec();
    }
  }

  private async markInvoicePaid(
    invoice: BusinessInvoiceDocument,
    params: {
      business: BusinessDocument;
      subscription?: BusinessSubscriptionDocument | null;
      customerId?: string;
      paymentIntentId?: string;
      paymentMethodId?: string;
      eventId?: string;
    },
  ): Promise<void> {
    const isActivationInvoice = this.isActivationInvoice(invoice);

    await this.invoiceModel
      .updateOne(
        { _id: invoice._id },
        {
          $set: {
            status: 'paid',
            paidAt: new Date(),
            'stripe.customerId':
              params.customerId ??
              invoice.stripe?.customerId ??
              params.subscription?.stripe?.customerId ??
              params.business.billing?.stripeCustomerId,
            'stripe.paymentIntentId':
              params.paymentIntentId ?? invoice.stripe?.paymentIntentId,
            'stripe.paymentMethodId':
              params.paymentMethodId ??
              invoice.stripe?.paymentMethodId ??
              params.subscription?.stripe?.paymentMethodId ??
              params.business.billing?.defaultPaymentMethodId,
            ...(params.eventId
              ? { 'stripe.latestEventId': params.eventId }
              : {}),
            'payment.attemptedAt': new Date(),
            'payment.failedAt': null,
            'payment.lastFailureCode': null,
            'payment.lastFailureMessage': null,
            'payment.nextRetryAt': null,
          },
        },
      )
      .exec();

    if (params.subscription) {
      await this.subscriptionModel
        .updateOne(
          { _id: params.subscription._id },
          {
            $set: {
              status: 'active',
              ...(isActivationInvoice
                ? {
                    activationPaymentStatus: 'succeeded',
                    activationPaymentAttemptedAt: new Date(),
                    activationPaymentSucceededAt: new Date(),
                    activationPaymentIntentId:
                      params.paymentIntentId ?? invoice.stripe?.paymentIntentId,
                  }
                : {}),
              ...(params.paymentIntentId
                ? { 'stripe.lastPaymentIntentId': params.paymentIntentId }
                : {}),
              'stripe.lastPaymentStatus': 'succeeded',
              ...(params.customerId
                ? { 'stripe.customerId': params.customerId }
                : {}),
              ...(params.paymentMethodId
                ? { 'stripe.paymentMethodId': params.paymentMethodId }
                : {}),
            },
          },
        )
        .exec();
    }

    if (!isActivationInvoice) {
      await this.reactivateBusiness(params.business, params.subscription);
    }
  }

  private async markInvoicePaymentFailure(
    invoice: BusinessInvoiceDocument,
    params: {
      business: BusinessDocument;
      subscription?: BusinessSubscriptionDocument | null;
      failureCode?: string | null;
      failureMessage: string;
      nextRetryAt: Date | null;
      eventId?: string;
    },
  ): Promise<void> {
    const retryCount = Number(invoice.payment?.retryCount ?? 0) + 1;
    const isActivationInvoice = this.isActivationInvoice(invoice);

    await this.invoiceModel
      .updateOne(
        { _id: invoice._id },
        {
          $set: {
            status: 'payment_failed',
            'payment.attemptedAt': new Date(),
            'payment.failedAt': new Date(),
            'payment.lastFailureCode': params.failureCode ?? null,
            'payment.lastFailureMessage': params.failureMessage,
            'payment.nextRetryAt': params.nextRetryAt,
            ...(params.eventId
              ? { 'stripe.latestEventId': params.eventId }
              : {}),
          },
          $inc: {
            'payment.retryCount': 1,
          },
        },
      )
      .exec();

    if (params.subscription) {
      await this.subscriptionModel
        .updateOne(
          { _id: params.subscription._id },
          {
            $set: {
              status: isActivationInvoice ? 'pending_payment' : 'past_due',
              ...(isActivationInvoice
                ? {
                    activationPaymentStatus: 'failed',
                    activationPaymentAttemptedAt: new Date(),
                  }
                : {}),
              'stripe.lastPaymentStatus': 'failed',
            },
          },
        )
        .exec();
    }

    await this.businessModel
      .updateOne(
        { _id: params.business._id },
        {
          $set: {
            miraStatus: isActivationInvoice
              ? params.business.miraStatus ?? 'pending_setup'
              : 'degraded',
          },
        },
      )
      .exec();

    void retryCount;
  }

  private async loadBillingContext(invoice: BusinessInvoiceDocument): Promise<{
    business: BusinessDocument;
    subscription: BusinessSubscriptionDocument | null;
  }> {
    const [business, subscription] = await Promise.all([
      this.businessModel.findById(invoice.business).exec(),
      invoice.subscription
        ? this.subscriptionModel.findById(invoice.subscription).exec()
        : this.subscriptionModel.findOne({ business: invoice.business }).exec(),
    ]);

    if (!business) {
      throw new NotFoundException('Business not found for invoice');
    }

    return {
      business,
      subscription,
    };
  }

  private async requireInvoiceForBusiness(
    businessId: Types.ObjectId,
    invoiceId: string,
  ): Promise<BusinessInvoiceDocument> {
    if (!Types.ObjectId.isValid(invoiceId)) {
      throw new NotFoundException('Invoice not found');
    }

    const invoice = await this.invoiceModel
      .findOne({
        _id: new Types.ObjectId(invoiceId),
        business: businessId,
      })
      .exec();

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }

  private async requireInvoiceById(
    invoiceId: string | Types.ObjectId,
  ): Promise<BusinessInvoiceDocument> {
    const objectId =
      typeof invoiceId === 'string' ? new Types.ObjectId(invoiceId) : invoiceId;
    const invoice = await this.invoiceModel.findById(objectId).exec();
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }
    return invoice;
  }

  private async nextAttemptNumber(invoiceId: Types.ObjectId): Promise<number> {
    const lastAttempt = await this.paymentAttemptModel
      .findOne({ businessInvoice: invoiceId })
      .sort({ attemptNumber: -1, createdAt: -1 })
      .select('attemptNumber')
      .lean()
      .exec();

    return Number(lastAttempt?.attemptNumber ?? 0);
  }

  private mapInvoiceSummary(invoice: any) {
    return {
      id: String(invoice._id),
      subscriptionId: invoice.subscription
        ? String(invoice.subscription)
        : null,
      invoiceType: invoice.invoiceType ?? 'recurring',
      billingMonthKey: invoice.billingMonthKey,
      status: invoice.status,
      currency: invoice.currency ?? 'USD',
      periodStart: this.toIsoOrNull(invoice.periodStart),
      periodEnd: this.toIsoOrNull(invoice.periodEnd),
      servicePeriodStart: this.toIsoOrNull(invoice.servicePeriodStart),
      servicePeriodEnd: this.toIsoOrNull(invoice.servicePeriodEnd),
      usagePeriodStart: this.toIsoOrNull(invoice.usagePeriodStart),
      usagePeriodEnd: this.toIsoOrNull(invoice.usagePeriodEnd),
      dueAt: this.toIsoOrNull(invoice.dueAt),
      finalizedAt: this.toIsoOrNull(invoice.finalizedAt),
      paidAt: this.toIsoOrNull(invoice.paidAt),
      totals: invoice.totals ?? null,
      summary: invoice.summary ?? null,
      paymentLinkUrl: invoice.manualPayment?.paymentLinkUrl ?? null,
      paymentLinkExpiresAt: this.toIsoOrNull(
        invoice.manualPayment?.paymentLinkExpiresAt,
      ),
      lastSentAt: this.toIsoOrNull(invoice.manualPayment?.lastSentAt),
      smsReminderSentAt: this.toIsoOrNull(
        invoice.manualPayment?.smsReminderSentAt,
      ),
      smsReminderCount: Number(invoice.manualPayment?.smsReminderCount ?? 0),
      payment: {
        retryCount: Number(invoice.payment?.retryCount ?? 0),
        attemptedAt: this.toIsoOrNull(invoice.payment?.attemptedAt),
        failedAt: this.toIsoOrNull(invoice.payment?.failedAt),
        lastFailureCode: invoice.payment?.lastFailureCode ?? null,
        lastFailureMessage: invoice.payment?.lastFailureMessage ?? null,
        nextRetryAt: this.toIsoOrNull(invoice.payment?.nextRetryAt),
      },
    };
  }

  private buildCheckoutReturnUrl(
    baseUrl: string,
    options: {
      invoiceId: string;
      payment: 'success' | 'cancelled';
      sessionIdPlaceholder?: boolean;
    },
  ): string {
    const url = new URL(baseUrl);
    url.searchParams.set('invoiceId', options.invoiceId);
    url.searchParams.set('payment', options.payment);

    let output = url.toString();
    if (options.sessionIdPlaceholder) {
      output += `${url.search ? '&' : '?'}session_id={CHECKOUT_SESSION_ID}`;
    }

    return output;
  }

  private computeNextRetryAt(retryCount: number, baseDate: Date): Date | null {
    const offsetDays = RETRY_DAY_OFFSETS[retryCount - 1];
    if (!offsetDays) {
      return null;
    }

    return this.addDays(baseDate, offsetDays);
  }

  private async createOrGetActivationInvoice(params: {
    businessId: Types.ObjectId;
    subscriptionId: Types.ObjectId;
    periodStart: Date;
    periodEnd: Date;
    amountUsd: number;
    currency: string;
    customerId?: string;
    paymentMethodId?: string;
  }): Promise<BusinessInvoiceDocument> {
    const billingMonthKey = this.buildActivationBillingMonthKey(
      params.periodStart,
    );

    const existing = await this.invoiceModel
      .findOne({
        business: params.businessId,
        invoiceType: 'activation',
        billingMonthKey,
      })
      .exec();

    if (existing) {
      return existing;
    }

    try {
      return await this.invoiceModel.create({
        business: params.businessId,
        subscription: params.subscriptionId,
        invoiceType: 'activation',
        periodStart: params.periodStart,
        periodEnd: params.periodEnd,
        servicePeriodStart: params.periodStart,
        servicePeriodEnd: params.periodEnd,
        usagePeriodStart: null,
        usagePeriodEnd: null,
        billingMonthKey,
        currency: String(params.currency || 'USD').toUpperCase(),
        seatSnapshot: {
          billableProvidersCount: 0,
          providerSeatAmountUsd: 0,
          providerSeatChargeUsd: 0,
          countedMemberIds: [],
        },
        usageSnapshot: {
          billableBookingsCount: 0,
          usageAmountPerBookingUsd: 0,
          usageAmountUsd: 0,
          countedUsageEventIds: [],
        },
        totals: {
          baseChargeUsd: this.roundUsd(params.amountUsd),
          providerSeatChargeUsd: 0,
          usageChargeUsd: 0,
          subtotalUsd: this.roundUsd(params.amountUsd),
          totalUsd: this.roundUsd(params.amountUsd),
        },
        status: 'finalized',
        dueAt: new Date(),
        finalizedAt: new Date(),
        stripe: {
          customerId: params.customerId,
          paymentMethodId: params.paymentMethodId,
        },
        payment: {
          retryCount: 0,
        },
        summary: {
          billableProvidersCount: 0,
          billableBookingsCount: 0,
          providerSeatAmountUsd: 0,
          bookingUsageAmountUsd: 0,
          baseChargeUsd: this.roundUsd(params.amountUsd),
          providerSeatChargeUsd: 0,
          usageChargeUsd: 0,
          totalUsd: this.roundUsd(params.amountUsd),
        },
        providerBreakdown: [],
        metadata: {
          source: 'setup_mira_activation',
          invoiceType: 'activation',
          activationAnchor: params.periodStart.toISOString(),
          intendedSubscriptionId: String(params.subscriptionId),
        },
      });
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as { code?: number }).code === 11000
      ) {
        const reloaded = await this.invoiceModel
          .findOne({
            business: params.businessId,
            invoiceType: 'activation',
            billingMonthKey,
          })
          .exec();
        if (reloaded) {
          return reloaded;
        }
      }

      throw error;
    }
  }

  private buildActivationBillingMonthKey(periodStart: Date): string {
    return `activation:${periodStart.toISOString()}`;
  }

  private isActivationInvoice(
    invoice: BusinessInvoiceDocument | { invoiceType?: string; metadata?: any },
  ): boolean {
    return (
      invoice.invoiceType === 'activation' ||
      invoice.metadata?.invoiceType === 'activation'
    );
  }

  private describeInvoiceForHumans(invoice: {
    invoiceType?: string;
    billingMonthKey?: string;
  }): string {
    if (invoice.invoiceType === 'activation') {
      return 'Mira activation invoice';
    }

    return `Billing invoice (${invoice.billingMonthKey})`;
  }

  private addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  }

  private toIsoOrNull(value?: Date | null): string | null {
    return value instanceof Date ? value.toISOString() : null;
  }

  private toCents(value: number): number {
    return Math.max(0, Math.round((Number(value) || 0) * 100));
  }

  private roundUsd(value: number): number {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  private formatUsd(value: number): string {
    return `$${this.roundUsd(value).toFixed(2)}`;
  }

  private describeError(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    return 'Unknown error';
  }
}
