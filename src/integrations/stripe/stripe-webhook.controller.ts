import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import Stripe from 'stripe';
import { StripeService } from './stripe.service';
import { TwilioService } from '../twilio/twilio.service';
import {
  Payment,
  PaymentDocument,
} from 'src/modules/payments/schemas/payment.schema';
import {
  Booking,
  BookingDocument,
} from 'src/modules/bookings/schemas/booking.schema';
import {
  Business,
  BusinessDocument,
} from 'src/modules/businesses/schemas/business.schema';
import { Plan, PlanDocument } from 'src/modules/businesses/schemas/plan.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from 'src/modules/businesses/schemas/subscription.schema';
import {
  Customer,
  CustomerDocument,
} from 'src/modules/customers/schemas/customer.schema';
import { ContextService } from 'src/modules/ai/context/context.service';
import { AuditLogsService } from 'src/shared/services/audit-logs.service';
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCES,
  AUDIT_SOURCES,
} from 'src/shared/constants/audit.constants';

@Controller('webhooks/stripe')
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);
  private readonly platformWebhookSecret?: string;
  private readonly connectWebhookSecret?: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly stripeService: StripeService,
    private readonly twilioService: TwilioService,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Plan.name)
    private readonly planModel: Model<PlanDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    private readonly contextService: ContextService,
    private readonly auditLogsService: AuditLogsService,
  ) {
    this.platformWebhookSecret = this.configService.get<string>(
      'integrations.stripe.webhookSecretPlatform',
    );
    this.connectWebhookSecret = this.configService.get<string>(
      'integrations.stripe.webhookSecretConnect',
    );
  }

  /**
   * Platform webhook endpoint:
   * - SaaS plan payment checkout events (no Stripe subscription lifecycle dependency)
   */
  @Post('platform')
  @HttpCode(HttpStatus.OK)
  async handlePlatformWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: unknown,
    @Headers('stripe-signature') signature?: string,
  ): Promise<{ received: boolean }> {
    const event = this.parseWebhookEvent(
      req,
      body,
      signature,
      this.platformWebhookSecret,
      'platform',
    );
    if (!event) return { received: false };

    this.processPlatformEventAsync(event).catch((err) => {
      this.logger.error(
        `Failed to process Stripe platform webhook event ${event.id} (${event.type})`,
        err,
      );
    });

    return { received: true };
  }

  /**
   * Connect webhook endpoint:
   * - Booking payment events from connected accounts
   */
  @Post('connect')
  @HttpCode(HttpStatus.OK)
  async handleConnectWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: unknown,
    @Headers('stripe-signature') signature?: string,
  ): Promise<{ received: boolean }> {
    const event = this.parseWebhookEvent(
      req,
      body,
      signature,
      this.connectWebhookSecret,
      'connect',
    );
    if (!event) return { received: false };

    this.processConnectEventAsync(event).catch((err) => {
      this.logger.error(
        `Failed to process Stripe connect webhook event ${event.id} (${event.type})`,
        err,
      );
    });

    return { received: true };
  }

  /**
   * Backward compatibility for existing webhook URL.
   * Treat legacy /webhooks/stripe endpoint as connect webhook.
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  async handleLegacyWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: unknown,
    @Headers('stripe-signature') signature?: string,
  ): Promise<{ received: boolean }> {
    this.logger.warn(
      'Stripe legacy webhook endpoint /webhooks/stripe is deprecated. Use /webhooks/stripe/platform or /webhooks/stripe/connect.',
    );
    return this.handleConnectWebhook(req, body, signature);
  }

  private parseWebhookEvent(
    req: RawBodyRequest<Request>,
    body: unknown,
    signature: string | undefined,
    webhookSecret: string | undefined,
    scope: 'platform' | 'connect',
  ): Stripe.Event | null {
    if (webhookSecret?.trim()) {
      if (!req.rawBody) {
        this.logger.warn(
          `Stripe ${scope} webhook received without rawBody; cannot verify signature`,
        );
        return null;
      }
      try {
        return this.stripeService.constructWebhookEvent(
          req.rawBody,
          signature ?? '',
          webhookSecret,
        );
      } catch (err) {
        this.logger.warn(
          `Stripe ${scope} webhook signature verification failed`,
          err,
        );
        return null;
      }
    }

    // Fallback for environments without webhook secret (not recommended).
    this.logger.warn(
      `STRIPE_WEBHOOK_SECRET_${scope.toUpperCase()} is not configured; accepting ${scope} webhook without signature verification`,
    );
    return body as Stripe.Event;
  }

  private async processPlatformEventAsync(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        await this.handlePlatformCheckoutSessionPaid(event.data.object);
        return;
      }
      case 'checkout.session.expired':
      case 'checkout.session.async_payment_failed': {
        await this.handlePlatformCheckoutSessionFailed(event.data.object);
        return;
      }
      default: {
        this.logger.log(
          `Unhandled Stripe platform webhook event type: ${event.type}`,
        );
      }
    }
  }

  private async processConnectEventAsync(event: Stripe.Event): Promise<void> {
    const connectedAccountId =
      typeof event.account === 'string' ? event.account : undefined;
    if (!connectedAccountId) {
      this.logger.warn(
        `Connect webhook event ${event.id} (${event.type}) missing event.account`,
      );
    }

    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        await this.handleCheckoutSessionPaid(
          event.data.object,
          connectedAccountId,
        );
        return;
      }
      case 'checkout.session.expired':
      case 'checkout.session.async_payment_failed': {
        await this.handleCheckoutSessionFailed(
          event.data.object,
          connectedAccountId,
        );
        return;
      }
      default: {
        this.logger.log(
          `Unhandled Stripe connect webhook event type: ${event.type}`,
        );
      }
    }
  }

  private isSaasPlanPaymentSession(session: Stripe.Checkout.Session): boolean {
    return (
      session.mode === 'payment' &&
      session.metadata?.flow === 'saas_plan_payment'
    );
  }

  private async findLocalBusinessSubscription(
    session: Stripe.Checkout.Session,
  ): Promise<BusinessSubscriptionDocument | null> {
    const localSubscriptionId = session.metadata?.localSubscriptionId;
    if (localSubscriptionId && Types.ObjectId.isValid(localSubscriptionId)) {
      const byId = await this.subscriptionModel
        .findById(localSubscriptionId)
        .exec();
      if (byId) return byId;
    }

    if (session.id) {
      return this.subscriptionModel
        .findOne({ 'stripe.checkoutSessionId': session.id })
        .exec();
    }

    return null;
  }

  private async createLocalBusinessSubscriptionFromSession(
    session: Stripe.Checkout.Session,
  ): Promise<BusinessSubscriptionDocument | null> {
    const businessId = session.metadata?.businessId;
    const planId = session.metadata?.planId;
    if (!businessId || !planId) return null;
    if (
      !Types.ObjectId.isValid(businessId) ||
      !Types.ObjectId.isValid(planId)
    ) {
      return null;
    }

    const plan = await this.planModel
      .findById(new Types.ObjectId(planId))
      .exec();
    if (!plan) {
      this.logger.warn(
        `Cannot create local subscription from session ${session.id}: plan not found`,
      );
      return null;
    }

    const created = await this.subscriptionModel.create({
      business: new Types.ObjectId(businessId),
      plan: plan._id,
      status: 'pending_payment',
      stripe: {
        checkoutSessionId: session.id,
        customerId:
          typeof session.customer === 'string' ? session.customer : undefined,
      },
      metadata: {
        ...(session.metadata || {}),
      },
    });
    return created;
  }

  private async handlePlatformCheckoutSessionPaid(
    session: Stripe.Checkout.Session,
  ): Promise<void> {
    if (!this.isSaasPlanPaymentSession(session)) {
      return;
    }

    let localSubscription = await this.findLocalBusinessSubscription(session);
    if (!localSubscription) {
      localSubscription =
        await this.createLocalBusinessSubscriptionFromSession(session);
    }
    if (!localSubscription) {
      this.logger.warn(
        `SaaS paid session ${session.id} did not match any local subscription`,
      );
      return;
    }

    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : undefined;
    let stripeCustomerId =
      typeof session.customer === 'string' ? session.customer : undefined;
    let paymentMethodId: string | undefined;
    let paymentMethodType: string | undefined;
    let paymentMethodCard:
      | {
          brand?: string;
          country?: string;
          expMonth?: number;
          expYear?: number;
          funding?: string;
          last4?: string;
        }
      | undefined;
    let mandateId: string | undefined;
    let setupFutureUsage: 'off_session' | 'on_session' | undefined;
    let paymentStatus: string | undefined = session.payment_status || undefined;

    if (paymentIntentId) {
      try {
        const paymentIntent =
          await this.stripeService.retrievePaymentIntent(paymentIntentId);
        paymentMethodId = paymentIntent.paymentMethodId;
        paymentMethodType = paymentIntent.paymentMethodType;
        paymentMethodCard = paymentIntent.paymentMethodCard;
        mandateId = paymentIntent.mandateId;
        setupFutureUsage = paymentIntent.setupFutureUsage;
        stripeCustomerId = stripeCustomerId || paymentIntent.customerId;
        paymentStatus = paymentIntent.status || paymentStatus;
      } catch (err) {
        this.logger.warn(
          `Failed to fetch PaymentIntent details for session ${session.id}`,
          err,
        );
      }
    }
    if (stripeCustomerId && paymentMethodId) {
      try {
        await this.stripeService.setCustomerDefaultPaymentMethod(
          stripeCustomerId,
          paymentMethodId,
        );
      } catch (err) {
        this.logger.warn(
          `Failed setting default payment method for customer ${stripeCustomerId}`,
          err,
        );
      }
    }

    const setPayload: Record<string, unknown> = {
      status: 'paid',
      'stripe.checkoutSessionId': session.id,
      'stripe.lastPaymentStatus': paymentStatus || 'paid',
      metadata: {
        ...(localSubscription.metadata || {}),
        ...(session.metadata || {}),
      },
    };

    if (stripeCustomerId) {
      setPayload['stripe.customerId'] = stripeCustomerId;
    }
    if (paymentIntentId) {
      setPayload['stripe.lastPaymentIntentId'] = paymentIntentId;
    }
    if (paymentMethodId) {
      setPayload['stripe.paymentMethodId'] = paymentMethodId;
    }
    if (paymentMethodType) {
      setPayload['stripe.paymentMethodType'] = paymentMethodType;
    }
    if (mandateId) {
      setPayload['stripe.mandateId'] = mandateId;
    }
    if (setupFutureUsage) {
      setPayload['stripe.setupFutureUsage'] = setupFutureUsage;
    }
    if (paymentMethodCard) {
      setPayload['stripe.paymentMethodCard'] = paymentMethodCard;
    }
    if (stripeCustomerId && paymentMethodId) {
      setPayload['stripe.autoChargeReadyAt'] = new Date();
    }

    await this.subscriptionModel
      .updateOne(
        { _id: localSubscription._id },
        {
          $set: setPayload,
        },
      )
      .exec();

    await this.businessModel
      .updateOne(
        { _id: localSubscription.business },
        {
          $set: {
            activePlan: localSubscription.plan,
            activeSubscription: localSubscription._id,
          },
        },
      )
      .exec();
    this.auditLogsService.log({
      business: localSubscription.business,
      actorType: 'system',
      action: AUDIT_ACTIONS.subscriptionPaymentSucceeded,
      resource: AUDIT_RESOURCES.subscription,
      resourceId: localSubscription._id,
      after: {
        checkoutSessionId: session.id,
        paymentIntentId,
        stripeCustomerId,
        paymentMethodId,
        paymentStatus: paymentStatus || 'paid',
      },
      source: AUDIT_SOURCES.stripeWebhookPlatform,
      correlationId: session.id || undefined,
    });

    await this.ensureBusinessTwilioProvisioned(localSubscription.business);

    this.logger.log(
      `SaaS plan payment captured for subscription ${localSubscription._id.toString()}`,
    );
  }

  private hasCompleteTwilioSetup(business: {
    twilio?: {
      sid?: string;
      authToken?: string;
      mobileNumber?: string;
      messagingServiceSid?: string;
    };
  }): boolean {
    return Boolean(
      business.twilio?.sid &&
      business.twilio?.authToken &&
      business.twilio?.mobileNumber,
    );
  }

  private async ensureBusinessTwilioProvisioned(
    businessId: Types.ObjectId,
  ): Promise<void> {
    const claimed = await this.businessModel
      .findOneAndUpdate(
        {
          _id: businessId,
          'twilio.provisionStatus': { $ne: 'provisioning' },
          $or: [
            { 'twilio.sid': { $exists: false } },
            { 'twilio.sid': '' },
            { 'twilio.authToken': { $exists: false } },
            { 'twilio.authToken': '' },
            { 'twilio.mobileNumber': { $exists: false } },
            { 'twilio.mobileNumber': '' },
          ],
        },
        {
          $set: {
            'twilio.provisionStatus': 'provisioning',
            'twilio.provisionError': '',
          },
        },
        { new: true },
      )
      .select(
        'name mobile_number twilio.sid twilio.authToken twilio.mobileNumber twilio.messagingServiceSid twilio.provisionStatus',
      )
      .exec();

    if (!claimed) {
      const existing = await this.businessModel
        .findById(businessId)
        .select(
          'mobile_number twilio.sid twilio.authToken twilio.mobileNumber twilio.messagingServiceSid twilio.provisionStatus',
        )
        .lean()
        .exec();
      if (!existing) return;

      if (this.hasCompleteTwilioSetup(existing)) {
        if (existing.twilio?.provisionStatus !== 'ready') {
          await this.businessModel
            .updateOne(
              { _id: businessId },
              {
                $set: {
                  'twilio.provisionStatus': 'ready',
                  'twilio.provisionError': '',
                },
              },
            )
            .exec();
        }
      }
      return;
    }

    const hasCoreTwilioSetup = Boolean(
      claimed.twilio?.sid && claimed.twilio?.authToken,
    );
    if (
      hasCoreTwilioSetup &&
      !claimed.twilio?.mobileNumber &&
      claimed.mobile_number
    ) {
      await this.businessModel
        .updateOne(
          { _id: businessId },
          {
            $set: {
              'twilio.mobileNumber': claimed.mobile_number,
              'twilio.provisionStatus': 'ready',
              'twilio.provisionError': '',
            },
          },
        )
        .exec();
      this.auditLogsService.log({
        business: businessId,
        actorType: 'system',
        action: AUDIT_ACTIONS.twilioMobileBackfilled,
        resource: AUDIT_RESOURCES.business,
        resourceId: businessId,
        after: {
          mobileNumber: claimed.mobile_number,
        },
        source: AUDIT_SOURCES.stripeWebhookPlatform,
      });
      this.logger.log(
        `Backfilled twilio.mobileNumber from business.mobile_number for business ${businessId.toString()}`,
      );
      return;
    }

    if (!claimed.mobile_number) {
      await this.businessModel
        .updateOne(
          { _id: businessId },
          {
            $set: {
              'twilio.provisionStatus': 'failed',
              'twilio.provisionError': 'Missing business mobile_number',
            },
          },
        )
        .exec();
      this.auditLogsService.log({
        business: businessId,
        actorType: 'system',
        action: AUDIT_ACTIONS.twilioProvisionFailed,
        resource: AUDIT_RESOURCES.business,
        resourceId: businessId,
        outcome: 'failed',
        after: {
          reason: 'Missing business mobile_number',
        },
        source: AUDIT_SOURCES.stripeWebhookPlatform,
      });
      this.logger.warn(
        `Twilio provisioning skipped for business ${businessId.toString()}: missing mobile_number`,
      );
      return;
    }

    try {
      const twilioSetup = await this.twilioService.setupBusinessOnboarding({
        businessName: claimed.name || 'Business',
        ownerName: 'Owner',
        mobileNumber: claimed.mobile_number,
        fallbackToSimilar: process.env.TWILIO_ONBOARDING_FALLBACK === 'true',
      });

      await this.businessModel
        .updateOne(
          { _id: businessId },
          {
            $set: {
              'twilio.sid': twilioSetup.accountSid,
              'twilio.authToken': twilioSetup.authToken,
              'twilio.mobileNumber': twilioSetup.twilioMobileNumber,
              'twilio.messagingServiceSid': twilioSetup.messagingServiceSid,
              'twilio.provisionStatus': 'ready',
              'twilio.provisionError': '',
            },
          },
        )
        .exec();
      this.auditLogsService.log({
        business: businessId,
        actorType: 'system',
        action: AUDIT_ACTIONS.twilioProvisionSucceeded,
        resource: AUDIT_RESOURCES.business,
        resourceId: businessId,
        after: {
          accountSid: twilioSetup.accountSid,
          twilioMobileNumber: twilioSetup.twilioMobileNumber,
          messagingServiceSid: twilioSetup.messagingServiceSid,
        },
        source: AUDIT_SOURCES.stripeWebhookPlatform,
      });

      this.logger.log(
        `Twilio provisioning completed for business ${businessId.toString()} using number ${twilioSetup.twilioMobileNumber}`,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown Twilio error';
      await this.businessModel
        .updateOne(
          { _id: businessId },
          {
            $set: {
              'twilio.provisionStatus': 'failed',
              'twilio.provisionError': message.slice(0, 500),
            },
          },
        )
        .exec();
      this.auditLogsService.log({
        business: businessId,
        actorType: 'system',
        action: AUDIT_ACTIONS.twilioProvisionFailed,
        resource: AUDIT_RESOURCES.business,
        resourceId: businessId,
        outcome: 'failed',
        after: {
          reason: message.slice(0, 500),
        },
        source: AUDIT_SOURCES.stripeWebhookPlatform,
      });
      this.logger.error(
        `Twilio provisioning failed for business ${businessId.toString()}: ${message}`,
      );
    }
  }

  private async handlePlatformCheckoutSessionFailed(
    session: Stripe.Checkout.Session,
  ): Promise<void> {
    if (!this.isSaasPlanPaymentSession(session)) {
      return;
    }

    const localSubscription = await this.findLocalBusinessSubscription(session);
    if (!localSubscription) {
      return;
    }

    const failedStatus = session.status === 'expired' ? 'expired' : 'failed';
    await this.subscriptionModel
      .updateOne(
        { _id: localSubscription._id },
        {
          $set: {
            status: failedStatus,
            'stripe.checkoutSessionId': session.id,
            'stripe.lastPaymentStatus':
              session.payment_status || session.status || failedStatus,
            metadata: {
              ...(localSubscription.metadata || {}),
              ...(session.metadata || {}),
            },
          },
        },
      )
      .exec();
    this.auditLogsService.log({
      business: localSubscription.business,
      actorType: 'system',
      action: AUDIT_ACTIONS.subscriptionPaymentFailed,
      resource: AUDIT_RESOURCES.subscription,
      resourceId: localSubscription._id,
      outcome: 'failed',
      after: {
        status: failedStatus,
        checkoutSessionId: session.id,
        paymentStatus: session.payment_status || session.status || failedStatus,
      },
      source: AUDIT_SOURCES.stripeWebhookPlatform,
      correlationId: session.id || undefined,
    });

    await this.businessModel
      .updateOne(
        {
          _id: localSubscription.business,
          activeSubscription: localSubscription._id,
        },
        {
          $unset: {
            activePlan: '',
            activeSubscription: '',
          },
        },
      )
      .exec();
  }

  private async paymentBelongsToConnectedAccount(
    payment: PaymentDocument,
    connectedAccountId?: string,
  ): Promise<boolean> {
    if (!connectedAccountId) {
      return true;
    }

    const business = await this.businessModel
      .findById(payment.business)
      .select('stripeConnectAccountId')
      .lean()
      .exec();

    if (!business?.stripeConnectAccountId) {
      return false;
    }

    return business.stripeConnectAccountId === connectedAccountId;
  }

  private async handleCheckoutSessionPaid(
    session: Stripe.Checkout.Session,
    connectedAccountId?: string,
  ): Promise<void> {
    const payment = await this.findOrCreatePaymentFromSession(
      session,
      connectedAccountId,
      'pending',
    );
    if (!payment) {
      this.logger.warn(
        `Stripe paid session ${session.id} did not match any local payment`,
      );
      return;
    }

    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : undefined;
    let stripeCustomerId =
      typeof session.customer === 'string' ? session.customer : undefined;
    let paymentMethodId: string | undefined;
    let paymentMethodCard:
      | {
          brand?: string;
          country?: string;
          expMonth?: number;
          expYear?: number;
          funding?: string;
          last4?: string;
        }
      | undefined;

    if (paymentIntentId) {
      try {
        const paymentIntent = await this.stripeService.retrievePaymentIntent(
          paymentIntentId,
          connectedAccountId,
        );
        stripeCustomerId = stripeCustomerId || paymentIntent.customerId;
        paymentMethodId = paymentIntent.paymentMethodId;
        paymentMethodCard = paymentIntent.paymentMethodCard;
      } catch (err) {
        this.logger.warn(
          `Failed to fetch booking PaymentIntent details for session ${session.id}`,
          err,
        );
      }
    }

    if (stripeCustomerId && paymentMethodId) {
      try {
        await this.stripeService.setCustomerDefaultPaymentMethod(
          stripeCustomerId,
          paymentMethodId,
          connectedAccountId,
        );
      } catch (err) {
        this.logger.warn(
          `Failed setting default payment method for booking customer ${stripeCustomerId}`,
          err,
        );
      }
    }

    await this.paymentModel
      .updateOne(
        { _id: payment._id },
        {
          $set: {
            status: 'succeeded',
            'stripe.checkoutSessionId': session.id,
            'stripe.paymentIntentId': paymentIntentId,
            'stripe.customerId': stripeCustomerId,
            ...(paymentMethodId
              ? { 'stripe.paymentMethodId': paymentMethodId }
              : {}),
          },
        },
      )
      .exec();

    await this.bookingModel
      .updateOne(
        {
          _id: payment.booking,
          business: payment.business,
        },
        {
          $set: {
            status: 'confirmed',
            paymentStatus: 'paid',
          },
        },
      )
      .exec();

    const customerStripeUpdate: Record<string, unknown> = {
      ...(stripeCustomerId ? { 'stripe.customerId': stripeCustomerId } : {}),
      ...(paymentMethodId
        ? { 'stripe.defaultPaymentMethodId': paymentMethodId }
        : {}),
      ...(paymentMethodCard?.brand
        ? { 'stripe.brand': paymentMethodCard.brand }
        : {}),
      ...(paymentMethodCard?.last4
        ? { 'stripe.last4': paymentMethodCard.last4 }
        : {}),
    };

    if (payment.customer && Object.keys(customerStripeUpdate).length > 0) {
      const customerId =
        payment.customer instanceof Types.ObjectId
          ? payment.customer
          : new Types.ObjectId(payment.customer as Types.ObjectId);
      await this.customerModel
        .updateOne(
          {
            _id: customerId,
            business: payment.business,
          },
          { $set: customerStripeUpdate },
        )
        .exec();
      this.contextService.clearCache(payment.business, customerId);
    }
    this.auditLogsService.log({
      business: payment.business,
      actorType: 'system',
      action: AUDIT_ACTIONS.bookingPaymentSucceeded,
      resource: AUDIT_RESOURCES.payment,
      resourceId: payment._id,
      after: {
        bookingId: payment.booking.toString(),
        checkoutSessionId: session.id,
        paymentIntentId,
      },
      source: AUDIT_SOURCES.stripeWebhookConnect,
      correlationId: session.id || undefined,
    });

    this.logger.log(
      `Stripe payment confirmed for booking ${payment.booking.toString()}`,
    );
  }

  private async handleCheckoutSessionFailed(
    session: Stripe.Checkout.Session,
    connectedAccountId?: string,
  ): Promise<void> {
    const payment = await this.findOrCreatePaymentFromSession(
      session,
      connectedAccountId,
      'failed',
    );
    if (!payment) return;

    // Do not overwrite succeeded payments.
    if (payment.status !== 'succeeded') {
      await this.paymentModel
        .updateOne(
          { _id: payment._id },
          {
            $set: {
              status: 'failed',
              'stripe.checkoutSessionId': session.id,
            },
          },
        )
        .exec();

      await this.bookingModel
        .updateOne(
          {
            _id: payment.booking,
            business: payment.business,
          },
          {
            $set: {
              paymentStatus: 'requires_payment',
            },
          },
        )
        .exec();
      this.auditLogsService.log({
        business: payment.business,
        actorType: 'system',
        action: AUDIT_ACTIONS.bookingPaymentFailed,
        resource: AUDIT_RESOURCES.payment,
        resourceId: payment._id,
        outcome: 'failed',
        after: {
          bookingId: payment.booking.toString(),
          checkoutSessionId: session.id,
        },
        source: AUDIT_SOURCES.stripeWebhookConnect,
        correlationId: session.id || undefined,
      });
    }
  }

  private async findPaymentFromSession(
    session: Stripe.Checkout.Session,
    connectedAccountId?: string,
  ): Promise<PaymentDocument | null> {
    if (session.id) {
      const bySession = await this.paymentModel
        .findOne({ 'stripe.checkoutSessionId': session.id })
        .exec();
      if (
        bySession &&
        (await this.paymentBelongsToConnectedAccount(
          bySession,
          connectedAccountId,
        ))
      ) {
        return bySession;
      }
    }

    const paymentId = session.metadata?.paymentId;
    if (paymentId) {
      const byPaymentId = await this.paymentModel.findById(paymentId).exec();
      if (
        byPaymentId &&
        (await this.paymentBelongsToConnectedAccount(
          byPaymentId,
          connectedAccountId,
        ))
      ) {
        return byPaymentId;
      }
    }

    const bookingId = session.metadata?.bookingId;
    if (bookingId) {
      const byBookingId = await this.paymentModel
        .findOne({ booking: bookingId })
        .exec();
      if (
        byBookingId &&
        (await this.paymentBelongsToConnectedAccount(
          byBookingId,
          connectedAccountId,
        ))
      ) {
        return byBookingId;
      }
    }

    return null;
  }

  private async findOrCreatePaymentFromSession(
    session: Stripe.Checkout.Session,
    connectedAccountId: string | undefined,
    fallbackStatus: 'pending' | 'failed',
  ): Promise<PaymentDocument | null> {
    const existing = await this.findPaymentFromSession(
      session,
      connectedAccountId,
    );
    if (existing) {
      return existing;
    }

    const bookingId = session.metadata?.bookingId;
    if (!bookingId || !Types.ObjectId.isValid(bookingId)) {
      return null;
    }

    const booking = await this.bookingModel
      .findById(new Types.ObjectId(bookingId))
      .select('business customer amount currency')
      .lean()
      .exec();
    if (!booking) {
      return null;
    }

    if (connectedAccountId) {
      const business = await this.businessModel
        .findById(booking.business)
        .select('stripeConnectAccountId')
        .lean()
        .exec();
      if (!business?.stripeConnectAccountId) {
        return null;
      }
      if (business.stripeConnectAccountId !== connectedAccountId) {
        return null;
      }
    }

    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : undefined;
    const stripeCustomerId =
      typeof session.customer === 'string' ? session.customer : undefined;

    try {
      const created = await this.paymentModel
        .findOneAndUpdate(
          { booking: booking._id },
          {
            $setOnInsert: {
              business: booking.business,
              booking: booking._id,
              customer: booking.customer,
              amount: typeof booking.amount === 'number' ? booking.amount : 0,
              currency: booking.currency || 'USD',
              status: fallbackStatus,
            },
            $set: {
              'stripe.checkoutSessionId': session.id,
              'stripe.paymentIntentId': paymentIntentId,
              'stripe.customerId': stripeCustomerId,
            },
          },
          { new: true, upsert: true },
        )
        .exec();

      if (created) {
        this.logger.log(
          `Auto-created payment ${created._id.toString()} from Stripe session ${session.id} (booking ${bookingId})`,
        );
      }

      return created;
    } catch (error) {
      const maybeDuplicate = error as { code?: number };
      if (maybeDuplicate?.code === 11000) {
        return this.paymentModel.findOne({ booking: booking._id }).exec();
      }
      throw error;
    }
  }
}
