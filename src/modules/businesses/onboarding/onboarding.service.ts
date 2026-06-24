import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { randomBytes } from 'crypto';
import { Business, BusinessDocument } from '../schemas/business.schema';
import { Plan, PlanDocument } from '../schemas/plan.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from '../schemas/subscription.schema';
import { BusinessesService } from '../businesses.service';
import { StripeService } from 'src/integrations/stripe/stripe.service';
import { SquareOAuthService } from 'src/integrations/square/square-oauth.service';
import { OnboardingAISettingsDto } from './dto/onboarding-ai-settings.dto';
import { OnboardingCalendarProviderDto } from './dto/onboarding-calendar-provider.dto';
import { AuditLogsService } from 'src/shared/services/audit-logs.service';
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCES,
  AUDIT_SOURCES,
} from 'src/shared/constants/audit.constants';
import {
  OnboardingAISettingsResponseDto,
  OnboardingStripeResponseDto,
  OnboardingStripeStatusResponseDto,
  OnboardingCalendarProviderResponseDto,
} from './dto/onboarding-response.dto';
import {
  OnboardingPlanItemDto,
  OnboardingPlansResponseDto,
  OnboardingSubscriptionCheckoutDto,
  OnboardingSubscriptionCheckoutResponseDto,
} from './dto/onboarding-subscription.dto';
import type { SquareConnectResponseDto } from './dto/onboarding-square.dto';
import { UserDocument } from 'src/modules/users/schemas/user.schema';
import { ContextService } from 'src/modules/ai/context/context.service';

@Injectable()
export class OnboardingService {
  private readonly logger = new Logger(OnboardingService.name);

  constructor(
    @InjectModel(Business.name)
    private businessModel: Model<BusinessDocument>,
    @InjectModel(Plan.name)
    private planModel: Model<PlanDocument>,
    @InjectModel(BusinessSubscription.name)
    private subscriptionModel: Model<BusinessSubscriptionDocument>,
    private readonly businessesService: BusinessesService,
    private readonly stripeService: StripeService,
    private readonly squareOAuthService: SquareOAuthService,
    private readonly auditLogsService: AuditLogsService,
    private readonly contextService: ContextService,
  ) {}

  /**
   * Verify that the user owns the business
   */
  private async verifyBusinessOwnership(
    businessId: Types.ObjectId,
    user: UserDocument,
  ): Promise<BusinessDocument> {
    const business = await this.businessModel.findById(businessId).exec();
    if (!business) {
      throw new NotFoundException(
        `Business with ID ${businessId.toString()} not found`,
      );
    }

    if (business.owner.toString() !== user._id.toString()) {
      throw new ForbiddenException(
        'You do not have permission to access this business',
      );
    }

    return business;
  }

  /**
   * Step 2: Setup AI settings (same schema as GET/PATCH /businesses/ai/settings).
   */
  async completeAISettingsStep(
    businessId: Types.ObjectId,
    user: UserDocument,
    aiSettingsDto: OnboardingAISettingsDto,
  ): Promise<OnboardingAISettingsResponseDto> {
    await this.verifyBusinessOwnership(businessId, user);

    const doc = await this.businessesService.upsertAISettings(
      businessId,
      aiSettingsDto,
    );

    this.logger.log(
      `AI settings updated for business: ${businessId.toString()}`,
    );
    this.auditLogsService.log({
      business: businessId,
      user: user._id,
      actorType: 'user',
      action: AUDIT_ACTIONS.aiSettingsUpdated,
      resource: AUDIT_RESOURCES.aiSettings,
      resourceId: doc._id,
      after: {
        tone: doc.tone,
        responseLength: doc.responseLength,
        useEmojis: doc.useEmojis,
        alwaysGreetByName: doc.alwaysGreetByName,
        askForPaymentBeforeConfirm: doc.askForPaymentBeforeConfirm,
        hasCustomPrompt: Boolean(doc.customPrompt),
      },
      source: AUDIT_SOURCES.onboarding,
    });

    const d = doc as typeof doc & { createdAt?: Date; updatedAt?: Date };
    return {
      aiSettings: {
        id: doc._id.toString(),
        greetingMessage: doc.greetingMessage,
        fallbackMessage: doc.fallbackMessage,
        tone: doc.tone,
        responseLength: doc.responseLength,
        useEmojis: doc.useEmojis,
        alwaysGreetByName: doc.alwaysGreetByName,
        askForPaymentBeforeConfirm: doc.askForPaymentBeforeConfirm,
        customPrompt: doc.customPrompt,
        createdAt: d.createdAt?.toISOString(),
        updatedAt: d.updatedAt?.toISOString(),
      },
    };
  }

  /**
   * Step 3: Setup Stripe Connect
   */
  async completeStripeStep(
    businessId: Types.ObjectId,
    user: UserDocument,
    return_link: string,
  ): Promise<OnboardingStripeResponseDto> {
    // Verify ownership
    const business = await this.verifyBusinessOwnership(businessId, user);

    // Create Stripe Connect account
    const stripeAccount = await this.stripeService.createConnectAccount({
      country: 'US',
      type: 'company',
      email: business.email,
    });

    const accountLink = await this.stripeService.createAccountLink(
      stripeAccount.accountId,
      return_link,
      return_link,
    );

    // Update business with Stripe Connect account ID
    await this.businessesService.update(businessId, {
      stripeConnectAccountId: stripeAccount.accountId,
    });

    this.logger.log(
      `Stripe Connect setup completed for business: ${businessId.toString()}`,
    );
    this.auditLogsService.log({
      business: businessId,
      user: user._id,
      actorType: 'user',
      action: AUDIT_ACTIONS.stripeConnectCreated,
      resource: AUDIT_RESOURCES.business,
      resourceId: businessId,
      after: {
        stripeConnectAccountId: stripeAccount.accountId,
      },
      source: AUDIT_SOURCES.onboarding,
    });

    return {
      stripeAccount: {
        id: stripeAccount.accountId,
        accountId: stripeAccount.accountId,
        onboardingUrl: accountLink.url,
        detailsSubmitted: stripeAccount.detailsSubmitted,
      },
      business: {
        id: business._id.toString(),
        stripeConnectAccountId: stripeAccount.accountId,
      },
    };
  }

  async getStripeStatus(
    businessId: Types.ObjectId,
    user: UserDocument,
    returnLink?: string,
  ): Promise<OnboardingStripeStatusResponseDto> {
    const business = await this.verifyBusinessOwnership(businessId, user);
    const accountId = business.stripeConnectAccountId?.trim();

    if (!accountId) {
      return {
        stripeAccount: {
          connected: false,
          detailsSubmitted: false,
          chargesEnabled: false,
          payoutsEnabled: false,
          currentlyDue: [],
          eventuallyDue: [],
          pastDue: [],
          pendingVerification: [],
          isFullyOnboarded: false,
        },
        business: {
          id: business._id.toString(),
          stripeConnectAccountId: undefined,
        },
      };
    }

    const status = await this.stripeService.getConnectAccountStatus(accountId);

    let onboardingUrl: string | undefined;
    if (!status.isFullyOnboarded && returnLink?.trim()) {
      const link = await this.stripeService.createAccountLink(
        accountId,
        returnLink.trim(),
        returnLink.trim(),
      );
      onboardingUrl = link.url;
    }

    return {
      stripeAccount: {
        connected: status.isFullyOnboarded,
        accountId: status.accountId,
        detailsSubmitted: status.detailsSubmitted,
        chargesEnabled: status.chargesEnabled,
        payoutsEnabled: status.payoutsEnabled,
        cardPaymentsCapability: status.cardPaymentsCapability,
        transfersCapability: status.transfersCapability,
        currentlyDue: status.currentlyDue,
        eventuallyDue: status.eventuallyDue,
        pastDue: status.pastDue,
        pendingVerification: status.pendingVerification,
        disabledReason: status.disabledReason,
        isFullyOnboarded: status.isFullyOnboarded,
        onboardingUrl,
      },
      business: {
        id: business._id.toString(),
        stripeConnectAccountId: business.stripeConnectAccountId,
      },
    };
  }

  /**
   * Step 4: Setup calendar provider
   */
  async completeCalendarProviderStep(
    businessId: Types.ObjectId,
    user: UserDocument,
    calendarProviderDto: OnboardingCalendarProviderDto,
  ): Promise<OnboardingCalendarProviderResponseDto> {
    // Verify ownership
    await this.verifyBusinessOwnership(businessId, user);

    // Update business with calendar provider
    const setPayload: Record<string, unknown> = {
      calendar_provider: calendarProviderDto.calendar_provider,
    };
    if (calendarProviderDto.calendar_provider === 'square') {
      if (calendarProviderDto.square?.id) {
        setPayload['square.id'] = calendarProviderDto.square.id;
      }
      if (calendarProviderDto.square?.client) {
        setPayload['square.client'] = calendarProviderDto.square.client;
      }
    }

    const updatedBusiness = await this.businessModel
      .findByIdAndUpdate(
        businessId,
        {
          $set: setPayload,
        },
        { new: true },
      )
      .exec();
    if (!updatedBusiness) {
      throw new NotFoundException(
        `Business with ID ${businessId.toString()} not found`,
      );
    }

    this.logger.log(
      `Calendar provider updated for business: ${businessId.toString()} to ${calendarProviderDto.calendar_provider}`,
    );
    this.auditLogsService.log({
      business: businessId,
      user: user._id,
      actorType: 'user',
      action: AUDIT_ACTIONS.calendarProviderUpdated,
      resource: AUDIT_RESOURCES.business,
      resourceId: businessId,
      after: {
        calendar_provider: updatedBusiness.calendar_provider,
        square: {
          id: updatedBusiness.square?.id,
          client: updatedBusiness.square?.client,
        },
      },
      source: AUDIT_SOURCES.onboarding,
    });
    this.contextService.clearCache(businessId);

    return {
      business: {
        id: updatedBusiness._id.toString(),
        calendar_provider: updatedBusiness.calendar_provider || 'native',
        square: {
          id: updatedBusiness.square?.id,
          client: updatedBusiness.square?.client,
        },
      },
    };
  }

  async getAvailablePlans(
    businessId: Types.ObjectId,
    user: UserDocument,
  ): Promise<OnboardingPlansResponseDto> {
    await this.verifyBusinessOwnership(businessId, user);

    const plans = await this.planModel
      .find({ isActive: true })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean()
      .exec();

    return {
      plans: plans.map((plan) =>
        this.mapPlanToDto(plan as PlanDocument & { _id: Types.ObjectId }),
      ),
    };
  }

  async getPublicPlans(): Promise<OnboardingPlansResponseDto> {
    const plans = await this.planModel
      .find({ isActive: true })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean()
      .exec();

    return {
      plans: plans.map((plan) =>
        this.mapPlanToDto(plan as PlanDocument & { _id: Types.ObjectId }),
      ),
    };
  }

  async startSubscriptionCheckout(
    businessId: Types.ObjectId,
    user: UserDocument,
    dto: OnboardingSubscriptionCheckoutDto,
  ): Promise<OnboardingSubscriptionCheckoutResponseDto> {
    const business = await this.verifyBusinessOwnership(businessId, user);

    const plan = await this.planModel.findById(dto.planId).exec();
    if (!plan || !plan.isActive) {
      throw new NotFoundException(
        'Selected plan does not exist or is inactive',
      );
    }
    const amountCents = Math.max(0, Math.round(plan.amountCents || 0));
    if (amountCents <= 0) {
      throw new BadRequestException(
        'Selected plan has invalid price amount configured',
      );
    }

    const existingActive = await this.subscriptionModel
      .findOne({
        business: businessId,
        status: { $in: ['paid', 'active', 'paused'] },
      })
      .sort({ createdAt: -1 })
      .exec();
    if (existingActive) {
      throw new BadRequestException(
        'Business already has an active subscription',
      );
    }

    const stripeCustomerId = await this.resolveStripeCustomerIdForBusiness(
      businessId,
      business,
    );

    const pendingSubscription = await this.subscriptionModel.create({
      business: businessId,
      plan: plan._id,
      status: 'pending_payment',
      stripe: {
        customerId: stripeCustomerId,
      },
      metadata: {
        source: 'onboarding',
      },
    });

    const metadata = {
      flow: 'saas_plan_payment',
      businessId: businessId.toString(),
      planId: plan._id.toString(),
      localSubscriptionId: pendingSubscription._id.toString(),
      planCode: plan.code,
    };

    const checkout = await this.stripeService.createCheckoutSession({
      amountCents,
      currency: plan.currency || 'usd',
      metadata,
      successUrl: dto.success_url,
      cancelUrl: dto.cancel_url,
      customerId: stripeCustomerId,
      setupFutureUsage: 'off_session',
      itemName: `${plan.name} plan`,
      itemDescription: `Subscription payment for ${plan.name} plan`,
    });

    await this.subscriptionModel
      .updateOne(
        { _id: pendingSubscription._id },
        {
          $set: {
            'stripe.checkoutSessionId': checkout.sessionId,
            metadata: {
              ...(pendingSubscription.metadata || {}),
              ...metadata,
            },
          },
        },
      )
      .exec();
    this.auditLogsService.log({
      business: businessId,
      user: user._id,
      actorType: 'user',
      action: AUDIT_ACTIONS.subscriptionCheckoutStarted,
      resource: AUDIT_RESOURCES.subscription,
      resourceId: pendingSubscription._id,
      after: {
        planId: plan._id.toString(),
        checkoutSessionId: checkout.sessionId,
        amountCents,
        currency: plan.currency || 'usd',
      },
      source: AUDIT_SOURCES.onboarding,
      correlationId: checkout.sessionId,
    });

    return {
      checkoutUrl: checkout.url,
      checkoutSessionId: checkout.sessionId,
      subscriptionId: pendingSubscription._id.toString(),
      plan: this.mapPlanToDto(plan),
    };
  }

  /**
   * Get Square OAuth authorization URL so the frontend can redirect the user to Square.
   */
  async getSquareConnectUrl(
    businessId: Types.ObjectId,
    user: UserDocument,
    params: { success_url?: string; error_url?: string },
  ): Promise<SquareConnectResponseDto> {
    await this.verifyBusinessOwnership(businessId, user);

    const success = params.success_url?.trim() || '';
    const error = params.error_url?.trim() || '';
    const statePayload = {
      b: businessId.toString(),
      s: success,
      e: error,
      n: randomBytes(12).toString('hex'),
    };
    const state = Buffer.from(JSON.stringify(statePayload), 'utf8').toString(
      'base64url',
    );

    const authorizationUrl = this.squareOAuthService.getAuthorizationUrl({
      state,
    });
    return { authorizationUrl, state };
  }

  /**
   * Handle Square OAuth callback: exchange code for tokens, save to business, return redirect URL.
   */
  async handleSquareOAuthCallback(
    code: string | undefined,
    state: string | undefined,
    queryError?: string,
  ): Promise<{ redirectTo: string }> {
    let businessId: string;
    let successUrl = '';
    let errorUrl = '';

    try {
      if (!state) {
        throw new BadRequestException('Missing state');
      }
      const decoded = JSON.parse(
        Buffer.from(state, 'base64url').toString('utf8'),
      ) as { b?: string; s?: string; e?: string };
      businessId = decoded.b ?? '';
      successUrl = decoded.s ?? '';
      errorUrl = decoded.e ?? '';
      if (!businessId) {
        throw new BadRequestException('Invalid state');
      }
    } catch {
      this.logger.warn('Square OAuth callback: invalid or missing state');
      return {
        redirectTo:
          errorUrl ||
          successUrl ||
          '/onboarding?square=error&reason=invalid_state',
      };
    }

    if (queryError === 'access_denied') {
      const redirect = errorUrl || successUrl || '/onboarding?square=denied';
      return { redirectTo: redirect };
    }

    if (!code) {
      const redirect =
        errorUrl ||
        successUrl ||
        '/onboarding?square=error&reason=missing_code';
      return { redirectTo: redirect };
    }

    try {
      const result = await this.squareOAuthService.exchangeCodeForTokens(code);
      const env = this.squareOAuthService.getEnvironment();

      await this.businessModel
        .updateOne(
          { _id: new Types.ObjectId(businessId) },
          {
            $set: {
              'square.access_token': result.access_token,
              'square.refresh_token': result.refresh_token ?? undefined,
              'square.expires_at': result.expires_at
                ? new Date(result.expires_at)
                : undefined,
              'square.merchant_id': result.merchant_id,
              'square.environment': env,
              calendar_provider: 'square',
            },
          },
        )
        .exec();
      this.contextService.clearCache(new Types.ObjectId(businessId));
      this.logger.log(`Square OAuth completed for business: ${businessId}`);
      this.auditLogsService.log({
        business: businessId,
        actorType: 'system',
        action: AUDIT_ACTIONS.squareOauthConnected,
        resource: AUDIT_RESOURCES.business,
        resourceId: businessId,
        after: {
          merchantId: result.merchant_id,
          environment: env,
          hasRefreshToken: Boolean(result.refresh_token),
          calendar_provider: 'square',
        },
        source: AUDIT_SOURCES.squareOauthCallback,
      });

      // Try to fetch merchant locations and store a default location id
      try {
        const locations = await this.squareOAuthService.getMerchantLocations(
          result.access_token,
        );
        if (locations && locations.length > 0) {
          const primary = locations[0];
          if (primary?.id) {
            await this.businessModel
              .updateOne(
                { _id: new Types.ObjectId(businessId) },
                {
                  $set: {
                    'square.location_id': primary.id,
                  },
                },
              )
              .exec();
            this.contextService.clearCache(new Types.ObjectId(businessId));
            this.logger.log(
              `Stored Square location ${primary.id} for business: ${businessId}`,
            );
            this.auditLogsService.log({
              business: businessId,
              actorType: 'system',
              action: AUDIT_ACTIONS.squareLocationStored,
              resource: AUDIT_RESOURCES.business,
              resourceId: businessId,
              after: {
                locationId: primary.id,
              },
              source: AUDIT_SOURCES.squareOauthCallback,
            });
          }
        }
      } catch (err) {
        this.logger.warn(
          `Failed to fetch/store Square location for business ${businessId}:`,
          err,
        );
      }

      return {
        redirectTo: successUrl || '/onboarding?step=4&square=success',
      };
    } catch (err) {
      this.logger.warn(
        `Square OAuth token exchange failed for business ${businessId}:`,
        err,
      );
      this.auditLogsService.log({
        business: businessId,
        actorType: 'system',
        action: AUDIT_ACTIONS.squareOauthFailed,
        resource: AUDIT_RESOURCES.business,
        resourceId: businessId,
        outcome: 'failed',
        after: {
          reason: err instanceof Error ? err.message : 'token_exchange_failed',
        },
        source: AUDIT_SOURCES.squareOauthCallback,
      });
      const append = successUrl?.includes('?')
        ? '&square=error'
        : '?square=error';
      return {
        redirectTo:
          errorUrl || successUrl
            ? `${errorUrl || successUrl}${append}`
            : '/onboarding?square=error&reason=token_exchange',
      };
    }
  }

  private mapPlanToDto(plan: PlanDocument): OnboardingPlanItemDto {
    return {
      id: plan._id.toString(),
      code: plan.code,
      name: plan.name,
      description: plan.description,
      features: plan.features || [],
      currency: (plan.currency || 'usd').toUpperCase(),
      amountCents: plan.amountCents || 0,
      interval: plan.interval || 'month',
    };
  }

  private async resolveStripeCustomerIdForBusiness(
    businessId: Types.ObjectId,
    business: BusinessDocument,
  ): Promise<string> {
    const latestSubscription = await this.subscriptionModel
      .findOne({
        business: businessId,
        'stripe.customerId': { $exists: true, $ne: '' },
      })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    if (latestSubscription?.stripe?.customerId) {
      return latestSubscription.stripe.customerId;
    }

    const created = await this.stripeService.createCustomer({
      email: business.email,
      name: business.name,
      metadata: {
        businessId: businessId.toString(),
      },
    });
    return created.customerId;
  }
}
