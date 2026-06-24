import { Injectable, BadRequestException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseIntegrationService } from '../common/base-integration.service';
import Stripe from 'stripe';

export interface StripeConnectAccountStatus {
  accountId: string;
  detailsSubmitted: boolean;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  cardPaymentsCapability?: string;
  transfersCapability?: string;
  currentlyDue: string[];
  eventuallyDue: string[];
  pastDue: string[];
  pendingVerification: string[];
  disabledReason?: string;
  isFullyOnboarded: boolean;
}

export interface StripeSetupIntentStatus {
  id: string;
  status?: string;
  customerId?: string;
  paymentMethodId?: string;
  paymentMethodType?: string;
  paymentMethodCard?: {
    brand?: string;
    country?: string;
    expMonth?: number;
    expYear?: number;
    funding?: string;
    last4?: string;
  };
}

export interface StripeSubscriptionCreationResult {
  subscriptionId: string;
  status?: string;
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  latestInvoiceId?: string;
  latestPaymentIntentId?: string;
}

@Injectable()
export class StripeService
  extends BaseIntegrationService
  implements OnModuleInit
{
  private stripeClient: Stripe;
  private secretKey: string;
  private isEnabled: boolean;
  private isInitialized: boolean = false;
  private initializationPromise: Promise<void> | null = null;

  constructor(configService: ConfigService) {
    super(configService, 'Stripe');
  }

  async onModuleInit(): Promise<void> {
    await this.initialize();
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this._doInitialize();

    try {
      await this.initializationPromise;
      this.isInitialized = true;
    } catch (error) {
      this.initializationPromise = null;
      throw error;
    }
  }

  private async _doInitialize(): Promise<void> {
    const config = this.configService.get<{
      secretKey: string;
      enabled: boolean;
    }>('integrations.stripe');

    if (!config) {
      this.logInfo('Stripe integration not configured');
      return;
    }

    this.isEnabled = config.enabled === true;
    this.secretKey = config.secretKey?.trim();

    if (!this.isEnabled) {
      this.logInfo('Stripe integration is disabled');
      return;
    }

    if (!this.secretKey) {
      this.logError(
        'Stripe secret key is missing',
        new Error('Missing credentials'),
      );
      throw new Error('Stripe Secret Key is required');
    }

    try {
      this.stripeClient = new Stripe(this.secretKey, {
        apiVersion: '2025-12-15.clover',
      });
      this.logInfo('Stripe integration initialized successfully');
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logError(
        `Failed to initialize Stripe client: ${errorMessage}`,
        error,
      );
      this.logInfo(
        'Stripe client initialization failed, but service will continue',
      );
    }
  }

  async healthCheck(): Promise<boolean> {
    if (!this.isEnabled || !this.stripeClient) {
      return false;
    }

    try {
      await this.stripeClient.balance.retrieve();
      return true;
    } catch (error) {
      this.logError('Stripe health check failed', error);
      return false;
    }
  }

  /**
   * Create a Stripe Connect account for a business
   */
  async createConnectAccount(businessInfo: {
    country: string;
    type?: 'individual' | 'company';
    email?: string;
  }): Promise<{
    accountId: string;
    detailsSubmitted: boolean;
  }> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    try {
      this.logInfo('Creating Stripe Connect account');

      const account = await this.stripeClient.accounts.create({
        type: 'express',
        country: businessInfo.country || 'US',
        email: businessInfo.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
      });

      this.logInfo(`Stripe Connect account created: ${account.id}`);

      return {
        accountId: account.id,
        detailsSubmitted: account.details_submitted || false,
      };
    } catch (error: unknown) {
      this.logError('Failed to create Stripe Connect account', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to create Stripe Connect account: ${errorMessage}`,
      );
    }
  }

  /**
   * Create an account link for Stripe Connect onboarding
   */
  async createAccountLink(
    accountId: string,
    returnUrl: string,
    refreshUrl: string,
  ): Promise<{ url: string }> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    try {
      this.logInfo(`Creating account link for Stripe account: ${accountId}`);

      const accountLink = await this.stripeClient.accountLinks.create({
        account: accountId,
        return_url: returnUrl,
        refresh_url: refreshUrl,
        type: 'account_onboarding',
      });

      this.logInfo(`Account link created: ${accountLink.url}`);

      return { url: accountLink.url };
    } catch (error: unknown) {
      this.logError('Failed to create Stripe account link', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to create Stripe account link: ${errorMessage}`,
      );
    }
  }

  /**
   * Retrieve Stripe Connect account onboarding/readiness status.
   */
  async getConnectAccountStatus(
    accountId: string,
  ): Promise<StripeConnectAccountStatus> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    const normalizedAccountId = accountId?.trim();
    if (!normalizedAccountId) {
      throw new BadRequestException('Stripe account ID is required');
    }

    try {
      const account =
        await this.stripeClient.accounts.retrieve(normalizedAccountId);
      const capabilities = account.capabilities || {};
      const requirements = account.requirements;

      const cardPaymentsCapability =
        typeof capabilities.card_payments === 'string'
          ? capabilities.card_payments
          : undefined;
      const transfersCapability =
        typeof capabilities.transfers === 'string'
          ? capabilities.transfers
          : undefined;
      const currentlyDue = requirements?.currently_due || [];
      const eventuallyDue = requirements?.eventually_due || [];
      const pastDue = requirements?.past_due || [];
      const pendingVerification = requirements?.pending_verification || [];
      const disabledReason =
        typeof requirements?.disabled_reason === 'string'
          ? requirements.disabled_reason
          : undefined;

      const isFullyOnboarded =
        account.details_submitted === true &&
        account.charges_enabled === true &&
        account.payouts_enabled === true &&
        currentlyDue.length === 0 &&
        cardPaymentsCapability === 'active' &&
        transfersCapability === 'active';

      return {
        accountId: account.id,
        detailsSubmitted: account.details_submitted || false,
        chargesEnabled: account.charges_enabled || false,
        payoutsEnabled: account.payouts_enabled || false,
        cardPaymentsCapability,
        transfersCapability,
        currentlyDue,
        eventuallyDue,
        pastDue,
        pendingVerification,
        disabledReason,
        isFullyOnboarded,
      };
    } catch (error: unknown) {
      this.logError(
        `Failed to retrieve Stripe Connect account status for ${normalizedAccountId}`,
        error,
      );
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to retrieve Stripe Connect status: ${errorMessage}`,
      );
    }
  }

  /**
   * Create a Stripe Checkout Session for a booking payment.
   * amountCents: amount in cents (e.g. 5000 for $50). currency: e.g. 'usd'.
   * successUrl/cancelUrl: optional; fallback from config integrations.stripe.checkoutSuccessUrl / checkoutCancelUrl.
   */
  async createCheckoutSession(params: {
    amountCents: number;
    currency: string;
    metadata?: Record<string, string>;
    successUrl?: string;
    cancelUrl?: string;
    stripeAccountId?: string;
    customerId?: string;
    setupFutureUsage?: 'off_session' | 'on_session';
    itemName?: string;
    itemDescription?: string;
  }): Promise<{ url: string; sessionId: string }> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    const successUrl =
      params.successUrl || 'https://example.com/payment/success';
    const cancelUrl = params.cancelUrl || 'https://example.com/payment/cancel';

    try {
      const session = await this.stripeClient.checkout.sessions.create(
        {
          mode: 'payment',
          customer: params.customerId,
          line_items: [
            {
              price_data: {
                currency: (params.currency || 'usd').toLowerCase(),
                unit_amount: params.amountCents,
                product_data: {
                  name: params.itemName || 'Appointment payment',
                  description:
                    params.itemDescription || 'Payment for your appointment',
                },
              },
              quantity: 1,
            },
          ],
          success_url: successUrl,
          cancel_url: cancelUrl,
          metadata: params.metadata || {},
          ...(params.setupFutureUsage
            ? {
                payment_intent_data: {
                  setup_future_usage: params.setupFutureUsage,
                },
              }
            : {}),
        },
        params.stripeAccountId
          ? { stripeAccount: params.stripeAccountId }
          : undefined,
      );

      const url = session.url;
      if (!url) {
        throw new Error('Stripe did not return a checkout URL');
      }

      return { url, sessionId: session.id };
    } catch (error: unknown) {
      this.logError('Failed to create Checkout Session', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to create payment link: ${errorMessage}`,
      );
    }
  }

  async retrievePaymentIntent(
    paymentIntentId: string,
    stripeAccountId?: string,
  ): Promise<{
    id: string;
    customerId?: string;
    paymentMethodId?: string;
    paymentMethodType?: string;
    paymentMethodCard?: {
      brand?: string;
      country?: string;
      expMonth?: number;
      expYear?: number;
      funding?: string;
      last4?: string;
    };
    mandateId?: string;
    setupFutureUsage?: 'off_session' | 'on_session';
    status?: string;
  }> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    try {
      const paymentIntent = await this.stripeClient.paymentIntents.retrieve(
        paymentIntentId,
        {
          expand: ['payment_method'],
        },
        stripeAccountId ? { stripeAccount: stripeAccountId } : undefined,
      );

      const customerId =
        typeof paymentIntent.customer === 'string'
          ? paymentIntent.customer
          : undefined;
      const paymentMethodId =
        typeof paymentIntent.payment_method === 'string'
          ? paymentIntent.payment_method
          : paymentIntent.payment_method?.id;
      const paymentMethod =
        typeof paymentIntent.payment_method === 'string'
          ? undefined
          : paymentIntent.payment_method;
      const paymentMethodType = paymentMethod?.type;
      const paymentMethodCard =
        paymentMethod?.type === 'card' && paymentMethod.card
          ? {
              brand: paymentMethod.card.brand || undefined,
              country: paymentMethod.card.country || undefined,
              expMonth: paymentMethod.card.exp_month || undefined,
              expYear: paymentMethod.card.exp_year || undefined,
              funding: paymentMethod.card.funding || undefined,
              last4: paymentMethod.card.last4 || undefined,
            }
          : undefined;
      const mandateRaw = (paymentIntent as unknown as { mandate?: unknown })
        .mandate;
      const mandateId = typeof mandateRaw === 'string' ? mandateRaw : undefined;
      const setupFutureUsage =
        paymentIntent.setup_future_usage === 'off_session' ||
        paymentIntent.setup_future_usage === 'on_session'
          ? paymentIntent.setup_future_usage
          : undefined;

      return {
        id: paymentIntent.id,
        customerId,
        paymentMethodId,
        paymentMethodType,
        paymentMethodCard,
        mandateId,
        setupFutureUsage,
        status: paymentIntent.status,
      };
    } catch (error: unknown) {
      this.logError('Failed to retrieve PaymentIntent', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to retrieve payment intent: ${errorMessage}`,
      );
    }
  }

  /**
   * Set customer's default payment method so future off-session charges can
   * run without collecting card details again.
   */
  async setCustomerDefaultPaymentMethod(
    customerId: string,
    paymentMethodId: string,
    stripeAccountId?: string,
  ): Promise<void> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    try {
      await this.stripeClient.customers.update(
        customerId,
        {
          invoice_settings: {
            default_payment_method: paymentMethodId,
          },
        },
        stripeAccountId ? { stripeAccount: stripeAccountId } : undefined,
      );
    } catch (error: unknown) {
      this.logError('Failed to set customer default payment method', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to set default payment method: ${errorMessage}`,
      );
    }
  }

  /**
   * Create or reuse a Stripe Customer for SaaS subscription billing.
   */
  async createCustomer(params: {
    email?: string;
    name?: string;
    metadata?: Record<string, string>;
    stripeAccountId?: string;
  }): Promise<{ customerId: string }> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    try {
      const customer = await this.stripeClient.customers.create(
        {
          email: params.email,
          name: params.name,
          metadata: params.metadata,
        },
        params.stripeAccountId
          ? { stripeAccount: params.stripeAccountId }
          : undefined,
      );

      return { customerId: customer.id };
    } catch (error: unknown) {
      this.logError('Failed to create Stripe customer', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to create Stripe customer: ${errorMessage}`,
      );
    }
  }

  async createSetupIntent(params: {
    customerId: string;
    metadata?: Record<string, string>;
    paymentMethodTypes?: Array<'card'>;
    usage?: 'off_session' | 'on_session';
    stripeAccountId?: string;
  }): Promise<{ setupIntentId: string; clientSecret: string }> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    try {
      const setupIntent = await this.stripeClient.setupIntents.create(
        {
          customer: params.customerId,
          usage: params.usage || 'off_session',
          payment_method_types: params.paymentMethodTypes || ['card'],
          metadata: params.metadata,
        },
        params.stripeAccountId
          ? { stripeAccount: params.stripeAccountId }
          : undefined,
      );

      if (!setupIntent.client_secret) {
        throw new Error('Stripe did not return a SetupIntent client secret');
      }

      return {
        setupIntentId: setupIntent.id,
        clientSecret: setupIntent.client_secret,
      };
    } catch (error: unknown) {
      this.logError('Failed to create SetupIntent', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to create SetupIntent: ${errorMessage}`,
      );
    }
  }

  async retrieveSetupIntent(
    setupIntentId: string,
    stripeAccountId?: string,
  ): Promise<StripeSetupIntentStatus> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    try {
      const setupIntent = await this.stripeClient.setupIntents.retrieve(
        setupIntentId,
        { expand: ['payment_method'] },
        stripeAccountId ? { stripeAccount: stripeAccountId } : undefined,
      );

      const paymentMethodId =
        typeof setupIntent.payment_method === 'string'
          ? setupIntent.payment_method
          : setupIntent.payment_method?.id;
      const paymentMethod =
        typeof setupIntent.payment_method === 'string'
          ? undefined
          : setupIntent.payment_method;

      return {
        id: setupIntent.id,
        status: setupIntent.status,
        customerId:
          typeof setupIntent.customer === 'string'
            ? setupIntent.customer
            : undefined,
        paymentMethodId,
        paymentMethodType: paymentMethod?.type,
        paymentMethodCard:
          paymentMethod?.type === 'card' && paymentMethod.card
            ? {
                brand: paymentMethod.card.brand || undefined,
                country: paymentMethod.card.country || undefined,
                expMonth: paymentMethod.card.exp_month || undefined,
                expYear: paymentMethod.card.exp_year || undefined,
                funding: paymentMethod.card.funding || undefined,
                last4: paymentMethod.card.last4 || undefined,
              }
            : undefined,
      };
    } catch (error: unknown) {
      this.logError('Failed to retrieve SetupIntent', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to retrieve SetupIntent: ${errorMessage}`,
      );
    }
  }

  async chargeSavedCard(params: {
    amountCents: number;
    currency: string;
    customerId: string;
    paymentMethodId: string;
    stripeAccountId?: string;
    metadata?: Record<string, string>;
    description?: string;
  }): Promise<{
    paymentIntentId: string;
    status?: string;
    succeeded: boolean;
  }> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    try {
      const intent = await this.stripeClient.paymentIntents.create(
        {
          amount: params.amountCents,
          currency: (params.currency || 'usd').toLowerCase(),
          customer: params.customerId,
          payment_method: params.paymentMethodId,
          confirm: true,
          off_session: true,
          metadata: params.metadata,
          description: params.description,
        },
        params.stripeAccountId
          ? { stripeAccount: params.stripeAccountId }
          : undefined,
      );

      return {
        paymentIntentId: intent.id,
        status: intent.status || undefined,
        succeeded: intent.status === 'succeeded',
      };
    } catch (error: unknown) {
      this.logError('Failed to charge saved card', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to charge saved card: ${errorMessage}`,
      );
    }
  }

  async createSubscription(params: {
    customerId: string;
    paymentMethodId: string;
    priceId: string;
    quantity?: number;
    metadata?: Record<string, string>;
    stripeAccountId?: string;
  }): Promise<StripeSubscriptionCreationResult> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    if (!params.priceId?.trim()) {
      throw new BadRequestException('Stripe price id is required');
    }

    try {
      const subscription = (await this.stripeClient.subscriptions.create(
        {
          customer: params.customerId,
          items: [
            {
              price: params.priceId,
              quantity:
                typeof params.quantity === 'number' && params.quantity > 0
                  ? params.quantity
                  : 1,
            },
          ],
          default_payment_method: params.paymentMethodId,
          metadata: params.metadata,
          payment_settings: {
            save_default_payment_method: 'on_subscription',
          },
          collection_method: 'charge_automatically',
          expand: ['latest_invoice.payment_intent'],
        },
        params.stripeAccountId
          ? { stripeAccount: params.stripeAccountId }
          : undefined,
      )) as Stripe.Subscription;

      const latestInvoice = subscription.latest_invoice as
        | Stripe.Invoice
        | string
        | null;
      const latestInvoiceId =
        typeof latestInvoice === 'string' ? latestInvoice : latestInvoice?.id;
      const latestPaymentIntent =
        typeof latestInvoice === 'string'
          ? undefined
          : (latestInvoice as any)?.payment_intent;
      const latestPaymentIntentId =
        typeof latestPaymentIntent === 'string'
          ? latestPaymentIntent
          : latestPaymentIntent?.id;
      const subscriptionData = subscription as any;

      return {
        subscriptionId: subscription.id,
        status: subscription.status || undefined,
        currentPeriodStart: subscriptionData.current_period_start
          ? new Date(subscriptionData.current_period_start * 1000)
          : undefined,
        currentPeriodEnd: subscriptionData.current_period_end
          ? new Date(subscriptionData.current_period_end * 1000)
          : undefined,
        latestInvoiceId,
        latestPaymentIntentId,
      };
    } catch (error: unknown) {
      this.logError('Failed to create subscription', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to create subscription: ${errorMessage}`,
      );
    }
  }

  /**
   * Retrieve a Checkout Session to verify payment status.
   */
  async retrieveCheckoutSession(
    sessionId: string,
    stripeAccountId?: string,
  ): Promise<{
    payment_status: string;
    status?: string;
  }> {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }

    try {
      const session = await this.stripeClient.checkout.sessions.retrieve(
        sessionId,
        { expand: [] },
        stripeAccountId ? { stripeAccount: stripeAccountId } : undefined,
      );
      return {
        payment_status: session.payment_status || 'unpaid',
        status: session.status || undefined,
      };
    } catch (error: unknown) {
      this.logError('Failed to retrieve Checkout Session', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to verify payment: ${errorMessage}`,
      );
    }
  }

  /**
   * Verify and construct a Stripe webhook event from raw request body.
   */
  constructWebhookEvent(
    rawBody: Buffer,
    signature: string,
    webhookSecret: string,
  ): Stripe.Event {
    if (!this.isEnabled || !this.stripeClient) {
      throw new BadRequestException('Stripe integration is not enabled');
    }
    if (!signature) {
      throw new BadRequestException('Missing Stripe signature header');
    }
    if (!webhookSecret?.trim()) {
      throw new BadRequestException('Missing Stripe webhook secret');
    }

    try {
      return this.stripeClient.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret.trim(),
      );
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Invalid Stripe webhook signature: ${errorMessage}`,
      );
    }
  }
}
