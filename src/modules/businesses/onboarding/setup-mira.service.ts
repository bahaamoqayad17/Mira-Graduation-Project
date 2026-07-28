import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthService } from '../../../auth/auth.service';
import { SetupMiraRegisterUserDto, SetupMiraBusinessDto, SetupMiraBillingSetupIntentDto, SetupMiraActivateDto, SetupMiraBusinessResponseDto, SetupMiraBillingSetupIntentResponseDto, SetupMiraActivateResponseDto, SetupMiraStatusResponseDto } from './dto/setup-mira.dto';
import { User, UserDocument } from '../../users/schemas/user.schema';
import { Business, BusinessDocument } from '../schemas/business.schema';
import { BusinessHours, BusinessHoursDocument } from '../schemas/business-hours.schema';
import {
  BusinessChannel,
  BusinessChannelDocument,
} from '../schemas/business-channel.schema';
import { AISettings, AISettingsDocument } from '../schemas/ai-settings.schema';
import { BusinessInvoice, BusinessInvoiceDocument } from '../schemas/business-invoice.schema';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import { Service, ServiceDocument } from '../../services/schemas/service.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from '../schemas/subscription.schema';
import { StripeService } from '../../../integrations/stripe/stripe.service';
import { BusinessBillingPaymentService } from '../billing/business-billing-payment.service';
import { TwilioService } from '../../../integrations/twilio/twilio.service';
import { AuditLogsService } from '../../../shared/services/audit-logs.service';
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCES,
  AUDIT_SOURCES,
} from '../../../shared/constants/audit.constants';

const ACTIVATION_CHARGE_AMOUNT_USD = 50;
const DEFAULT_SETUP_MIRA_BUSINESS_HOURS_SUMMARY =
  'Default business hours were created automatically (Monday to Saturday, 9:00 AM to 7:00 PM; Sunday closed).';

const MIRA_BASIC_BILLING = {
  code: 'mira_basic',
  name: 'MIRA Basic',
  baseAmountCents: 5000,
  providerSeatAmountCents: 0,
  confirmedBookingUsageAmountCents: 75,
  currency: 'usd',
  interval: 'month',
} as const;

const LIVE_LOCAL_SUBSCRIPTION_STATUSES: Array<
  BusinessSubscriptionDocument['status']
> = [
  'pending_payment',
  'paid',
  'active',
  'trialing',
  'incomplete',
  'unpaid',
  'past_due',
  'failed',
  'paused',
];

type WeeklyDay = {
  day: number;
  enabled: boolean;
  open: string;
  close: string;
  breaks?: Array<{
    label?: string;
    start?: string;
    end?: string;
  }>;
};

@Injectable()
export class SetupMiraOnboardingService {
  private readonly logger = new Logger(SetupMiraOnboardingService.name);

  constructor(
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(BusinessHours.name)
    private readonly businessHoursModel: Model<BusinessHoursDocument>,
    @InjectModel(BusinessChannel.name)
    private readonly businessChannelModel: Model<BusinessChannelDocument>,
    @InjectModel(AISettings.name)
    private readonly aiSettingsModel: Model<AISettingsDocument>,
    @InjectModel(BusinessInvoice.name)
    private readonly invoiceModel: Model<BusinessInvoiceDocument>,
    @InjectModel(Member.name) private readonly memberModel: Model<MemberDocument>,
    @InjectModel(Service.name) private readonly serviceModel: Model<ServiceDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
    private readonly stripeService: StripeService,
    private readonly businessBillingPaymentService: BusinessBillingPaymentService,
    private readonly twilioService: TwilioService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async createUser(
    dto: SetupMiraRegisterUserDto,
  ): Promise<{ access_token: string; user: { id: string; name: string; email: string; mobile_number: string; role: string } }> {
    const result = await this.authService.register({
      name: dto.name,
      email: dto.email,
      mobile_number: dto.mobile_number,
      password: dto.password,
      role: 'owner',
    });

    return result as {
      access_token: string;
      user: { id: string; name: string; email: string; mobile_number: string; role: string };
    };
  }

  async createBusiness(
    user: UserDocument,
    dto: SetupMiraBusinessDto,
  ): Promise<SetupMiraBusinessResponseDto> {
    const existing = await this.businessModel
      .findOne({
        owner: user._id,
        'onboarding.source': 'setup_mira',
      })
      .exec();

    const weekly = this.buildDefaultBusinessHoursSchedule();
    const onboardingState = 'billing_setup_pending';
    const businessHoursSeededAt = new Date();
    const onboardingStatus = {
      businessCreated: true,
      availabilityConfigured: true,
      businessHoursSeeded: true,
      aiSettingsCreated: true,
      billingMethodSaved: false,
      billingConsentAccepted: false,
      miraStandardAccepted: false,
      activated: false,
    };

    const businessPayload: Partial<BusinessDocument> & Record<string, unknown> = {
      owner: user._id,
      name: dto.name,
      email: dto.email.toLowerCase(),
      mobile_number: dto.mobile_number,
      description: dto.description,
      business_type: dto.business_type,
      timezone: dto.timezone,
      currency: dto.currency || 'USD',
      website: dto.website,
      social_media_urls: dto.social_media_urls || [],
      status: 'setup',
      isActive: false,
      miraStatus: 'pending_setup',
      onboarding: {
        source: 'setup_mira',
        ownerRole: dto.ownerRole || 'owner',
        state: onboardingState,
        availabilityPreset: 'backend_default',
        businessHoursSeededAt,
        preferences: [],
        setupStatus: onboardingStatus,
      },
      billing: {
        stripeCustomerId: existing?.billing?.stripeCustomerId,
      },
      miraStandard: existing?.miraStandard,
    };

    const business = existing
      ? await this.businessModel
          .findByIdAndUpdate(
            existing._id,
            { $set: businessPayload },
            { new: true },
          )
          .exec()
      : await this.businessModel.create(businessPayload);

    if (!business) {
      throw new BadRequestException('Failed to create setup business');
    }

    await this.memberModel.findOneAndUpdate(
      { user: user._id, business: business._id },
      {
        $set: {
          user: user._id,
          business: business._id,
          role: 'owner',
          status: 'active',
          isBookableProvider: false,
          providerDisplayName: user.name,
          serviceIds: [],
          bookingPriority: 100,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    await this.businessHoursModel.findOneAndUpdate(
      { business: business._id },
      {
        $set: {
          business: business._id,
          weekly,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    const aiSettings = await this.aiSettingsModel.findOneAndUpdate(
      { business: business._id },
      {
        $set: {
          business: business._id,
          greetingMessage:
            'Hi, I am MIRA. I can help with bookings, rescheduling, questions, and follow-ups.',
          fallbackMessage:
            'I am sorry, I could not complete that. Could you rephrase it?',
          tone: 'professional',
          responseLength: 'medium',
          useEmojis: false,
          alwaysGreetByName: true,
          askForPaymentBeforeConfirm: false,
          customPrompt: 'This is the public Setup MIRA onboarding business.',
        },
      },
      { upsert: true, new: true },
    );

    await this.businessModel.updateOne(
      { _id: business._id },
      {
        $set: {
          onboarding: {
            source: 'setup_mira',
            ownerRole: dto.ownerRole || 'owner',
            state: onboardingState,
            availabilityPreset: 'backend_default',
            businessHoursSeededAt,
            preferences: [],
            setupStatus: onboardingStatus,
          },
          miraStatus: 'pending_setup',
        },
      },
    );

    this.auditLogsService.log({
      business: business._id,
      user: user._id,
      actorType: 'user',
      action: AUDIT_ACTIONS.setupMiraBusinessCreated,
      resource: AUDIT_RESOURCES.business,
      resourceId: business._id,
      after: {
        name: business.name,
        status: business.status,
        timezone: business.timezone,
        onboardingState,
        businessHoursSeeded: true,
      },
      source: AUDIT_SOURCES.onboarding,
    });

    return {
      business: {
        id: business._id.toString(),
        name: business.name,
        status: business.status,
        miraStatus: (business as BusinessDocument & { miraStatus?: string })
          .miraStatus || 'pending_setup',
        timezone: business.timezone,
        currency: business.currency,
      },
      businessHours: {
        seeded: true,
        source: 'backend_default',
        timezone: business.timezone,
        summary: DEFAULT_SETUP_MIRA_BUSINESS_HOURS_SUMMARY,
      },
      aiSettings: {
        created: Boolean(aiSettings),
        tone: aiSettings?.tone || 'professional',
        responseLength: aiSettings?.responseLength || 'medium',
      },
      setupStatus: this.buildSetupStatus({
        business,
        hasServices: false,
        hasProviders: false,
      }),
    };
  }

  async createBillingSetupIntent(
    user: UserDocument,
    dto: SetupMiraBillingSetupIntentDto,
  ): Promise<SetupMiraBillingSetupIntentResponseDto> {
    const business = await this.requireSetupBusiness(user, dto.businessId);
    const customerId = await this.resolveStripeCustomerId(business, dto.cardholderName);
    const setupIntent = await this.stripeService.createSetupIntent({
      customerId,
      usage: 'off_session',
      metadata: {
        businessId: business._id.toString(),
        businessName: business.name,
        source: 'setup_mira',
        cardholderName: dto.cardholderName,
      },
    });

    await this.businessModel.updateOne(
      { _id: business._id },
      {
        $set: {
          billing: {
            ...(business.billing || {}),
            stripeCustomerId: customerId,
            setupIntentId: setupIntent.setupIntentId,
            setupIntentStatus: 'requires_confirmation',
          },
          onboarding: {
            ...(business.onboarding || {}),
            state: 'billing_setup_pending',
            setupStatus: {
              ...(business.onboarding?.setupStatus || {}),
              billingMethodSaved: false,
            },
          },
        },
      },
    );

    this.auditLogsService.log({
      business: business._id,
      user: user._id,
      actorType: 'user',
      action: AUDIT_ACTIONS.setupMiraBillingSetupIntentCreated,
      resource: AUDIT_RESOURCES.subscription,
      resourceId: business._id,
      after: {
        stripeCustomerId: customerId,
        setupIntentId: setupIntent.setupIntentId,
      },
      source: AUDIT_SOURCES.onboarding,
    });

    return {
      stripeCustomerId: customerId,
      setupIntentId: setupIntent.setupIntentId,
      clientSecret: setupIntent.clientSecret,
    };
  }

  async activate(
    user: UserDocument,
    dto: SetupMiraActivateDto,
  ): Promise<SetupMiraActivateResponseDto> {
    const business = await this.requireSetupBusiness(user, dto.businessId);
    const reusableSubscription = await this.findReusableLocalSubscription(
      business._id as Types.ObjectId,
    );
    const existingActivationInvoice = reusableSubscription
      ? await this.findLatestActivationInvoice(
          business._id as Types.ObjectId,
          reusableSubscription._id as Types.ObjectId,
        )
      : null;

    if (
      reusableSubscription?.activationPaymentStatus === 'succeeded' &&
      reusableSubscription.twilioProvisioningStatus &&
      reusableSubscription.twilioProvisioningStatus !== 'not_started' &&
      existingActivationInvoice
    ) {
      await this.syncBusinessAfterSuccessfulActivation({
        business,
        subscription: reusableSubscription,
      });

      const refreshedBusiness = await this.requireSetupBusiness(
        user,
        dto.businessId,
      );

      return this.buildActivateResponse({
        business: refreshedBusiness,
        subscription: reusableSubscription,
        activationInvoice: existingActivationInvoice,
      });
    }

    await this.businessModel
      .updateOne(
        { _id: business._id },
        {
          $set: {
            'onboarding.state': 'activation_payment_processing',
            'onboarding.activationRequestedAt': new Date(),
          },
        },
      )
      .exec();
    const setupIntent = await this.stripeService.retrieveSetupIntent(
      dto.billing.setupIntentId,
    );

    if (setupIntent.status !== 'succeeded') {
      throw new BadRequestException(
        'Stripe SetupIntent has not succeeded yet',
      );
    }

    if (setupIntent.customerId !== dto.billing.stripeCustomerId) {
      throw new BadRequestException(
        'Stripe customer mismatch for setup activation',
      );
    }

    if (setupIntent.paymentMethodId !== dto.billing.paymentMethodId) {
      throw new BadRequestException(
        'Stripe payment method mismatch for setup activation',
      );
    }

    const customerId = dto.billing.stripeCustomerId;
    const paymentMethodId = dto.billing.paymentMethodId;

    await this.stripeService.setCustomerDefaultPaymentMethod(
      customerId,
      paymentMethodId,
    );

    const paymentMethodCard =
      setupIntent.paymentMethodCard ||
      business.billing?.paymentMethodCard ||
      undefined;

    await this.persistVerifiedBillingForActivation({
      businessId: business._id as Types.ObjectId,
      customerId,
      paymentMethodId,
      paymentMethodCard,
      setupIntentId: setupIntent.id,
      setupIntentStatus: setupIntent.status,
      billingAcknowledged: dto.billing.billingAcknowledged,
      billingTermsVersion: dto.billing.billingTermsVersion,
    });

    const existingSubscription = reusableSubscription;
    const { periodStart, periodEnd } = this.resolveBillingPeriodForActivation(
      existingSubscription,
    );
    const subscriptionStatus = 'pending_payment';
    const subscriptionPayload = {
      business: business._id,
      status: subscriptionStatus,
      planSnapshot: {
        code: MIRA_BASIC_BILLING.code,
        name: MIRA_BASIC_BILLING.name,
        baseAmountCents: MIRA_BASIC_BILLING.baseAmountCents,
        providerSeatAmountCents: MIRA_BASIC_BILLING.providerSeatAmountCents,
        confirmedBookingUsageAmountCents:
          MIRA_BASIC_BILLING.confirmedBookingUsageAmountCents,
        currency: MIRA_BASIC_BILLING.currency,
        interval: MIRA_BASIC_BILLING.interval,
      },
      stripe: {
        customerId,
        paymentMethodId,
        paymentMethodType: setupIntent.paymentMethodType,
        paymentMethodCard,
        setupIntentId: setupIntent.id,
        setupFutureUsage: 'off_session' as const,
        autoChargeReadyAt: new Date(),
      },
      billingCycleAnchor: periodStart,
      baseMonthlyFeeUsd: ACTIVATION_CHARGE_AMOUNT_USD,
      activationChargeAmountUsd: ACTIVATION_CHARGE_AMOUNT_USD,
      activationPaymentStatus: 'pending' as const,
      twilioProvisioningStatus: 'not_started' as const,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
      canceledAt: undefined,
      metadata: {
        source: 'setup_mira',
        subscriptionLifecycle: 'local_first',
      },
    };

    const subscription = existingSubscription
      ? await this.subscriptionModel
          .findByIdAndUpdate(
            existingSubscription._id,
            {
              $set: subscriptionPayload,
              $unset: {
                canceledAt: '',
              },
            },
            { new: true },
          )
          .exec()
      : await this.subscriptionModel.create(subscriptionPayload);

    if (!subscription) {
      throw new BadRequestException(
        'Failed to create or update setup billing subscription',
      );
    }

    await this.retireDuplicateLocalSubscriptions(business._id, subscription._id);

    const activationCharge =
      await this.businessBillingPaymentService.ensureActivationInvoiceCharge({
        businessId: business._id as Types.ObjectId,
        subscriptionId: subscription._id as Types.ObjectId,
        periodStart,
        periodEnd,
        amountUsd: ACTIVATION_CHARGE_AMOUNT_USD,
        currency: MIRA_BASIC_BILLING.currency,
        customerId,
        paymentMethodId,
      });

    if (!activationCharge.charge.success) {
      await this.businessModel
        .updateOne(
          { _id: business._id },
          {
            $set: {
              'onboarding.state': 'activation_payment_failed',
              status: 'setup',
              isActive: false,
              miraStatus: 'pending_setup',
            },
          },
        )
        .exec();
      this.logger.warn(
        `Setup activation payment failed for business ${business._id.toString()}: ${activationCharge.charge.failureMessage ?? 'Unknown failure'}`,
      );
      throw new HttpException(
        {
          message: 'Activation payment failed',
          invoiceId: activationCharge.charge.invoiceId,
          invoiceStatus: activationCharge.charge.invoiceStatus,
          paymentLinkUrl: activationCharge.charge.paymentLinkUrl ?? null,
          failureMessage:
            activationCharge.charge.failureMessage ??
            'The activation payment could not be completed.',
          retryCount: activationCharge.charge.retryCount ?? 0,
          nextRetryAt: activationCharge.charge.nextRetryAt ?? null,
        },
        HttpStatus.PAYMENT_REQUIRED,
      );
    }

    const refreshedSubscription =
      (await this.subscriptionModel.findById(subscription._id).exec()) ??
      subscription;

    await this.applySuccessfulActivationBusinessState({
      business,
      subscriptionId: refreshedSubscription._id as Types.ObjectId,
      customerId,
      paymentMethodId,
      paymentMethodCard,
      setupIntent,
      preferences: dto.preferences,
      billingAcknowledged: dto.billing.billingAcknowledged,
      billingTermsVersion: dto.billing.billingTermsVersion,
      miraStandardAccepted: dto.miraStandard.accepted,
      miraStandardVersion: dto.miraStandard.version,
    });

    let twilioProvisioning =
      this.mapTwilioProvisioningFromSubscription(refreshedSubscription);

    if (refreshedSubscription.twilioProvisioningStatus === 'not_started') {
      twilioProvisioning = await this.provisionTwilioForActivatedBusiness({
        businessId: business._id as Types.ObjectId,
        subscriptionId: refreshedSubscription._id as Types.ObjectId,
        businessName: business.name,
        alreadyProvisionedNumber: business.twilioMobileNumber,
      });
    }

    this.auditLogsService.log({
      business: business._id,
      user: user._id,
      actorType: 'user',
      action:
        twilioProvisioning.status === 'provisioned'
          ? AUDIT_ACTIONS.twilioProvisionSucceeded
          : AUDIT_ACTIONS.twilioProvisionFailed,
      resource: AUDIT_RESOURCES.business,
      resourceId: business._id,
      after: {
        subscriptionId: refreshedSubscription._id.toString(),
        twilioProvisioningStatus: twilioProvisioning.status,
        twilioPhoneNumber: twilioProvisioning.phoneNumber ?? null,
        twilioMessagingServiceSid:
          twilioProvisioning.messagingServiceSid ?? null,
        failureMessage: twilioProvisioning.failureMessage ?? null,
      },
      source: AUDIT_SOURCES.onboarding,
    });

    this.auditLogsService.log({
      business: business._id,
      user: user._id,
      actorType: 'user',
      action: AUDIT_ACTIONS.setupMiraActivated,
      resource: AUDIT_RESOURCES.subscription,
      resourceId: refreshedSubscription._id,
      after: {
        businessStatus: 'active',
        subscriptionStatus: refreshedSubscription.status,
        stripeCustomerId: customerId,
        paymentMethodId,
        activationInvoiceId: activationCharge.charge.invoiceId,
        activationPaymentIntentId:
          activationCharge.charge.paymentIntentId ?? null,
        twilioProvisioningStatus: twilioProvisioning.status,
        twilioPhoneNumber: twilioProvisioning.phoneNumber ?? null,
      },
      source: AUDIT_SOURCES.onboarding,
    });

    await this.businessModel
      .updateOne(
        { _id: business._id },
        {
          $set: {
            'onboarding.state':
              twilioProvisioning.status === 'provisioned'
                ? 'active'
                : 'active_with_twilio_issue',
            miraStatus:
              twilioProvisioning.status === 'provisioned'
                ? 'active'
                : 'degraded',
          },
        },
      )
      .exec();

    const finalBusiness = await this.requireSetupBusiness(user, dto.businessId);
    const finalSubscription =
      (await this.subscriptionModel
        .findById(refreshedSubscription._id)
        .exec()) ?? refreshedSubscription;
    const finalActivationInvoice =
      (await this.findLatestActivationInvoice(
        business._id as Types.ObjectId,
        refreshedSubscription._id as Types.ObjectId,
      )) ?? activationCharge.invoice;

    return this.buildActivateResponse({
      business: finalBusiness,
      subscription: finalSubscription,
      activationInvoice: finalActivationInvoice,
      twilioProvisioning,
    });
  }

  async getStatus(
    user: UserDocument,
    businessId?: string,
  ): Promise<SetupMiraStatusResponseDto> {
    const business = await this.requireSetupBusiness(user, businessId);
    const hasServices = await this.serviceModel
      .countDocuments({ business: business._id, isActive: true })
      .exec();
    const hasProviders = await this.memberModel
      .countDocuments({
        business: business._id,
        status: 'active',
        isBookableProvider: true,
      })
      .exec();

    const billingReady = Boolean(
      business.billing?.stripeCustomerId &&
        business.billing?.defaultPaymentMethodId &&
        business.billing?.billingAcknowledgedAt,
    );

    const businessHoursReady = Boolean(
      business.onboarding?.setupStatus?.businessHoursSeeded ||
        business.onboarding?.setupStatus?.availabilityConfigured,
    );
    const aiReady = Boolean(
      business.onboarding?.setupStatus?.aiSettingsCreated,
    );
    const servicesReady = hasServices > 0;
    const providersReady = hasProviders > 0;
    const calendarReady = business.calendar_provider !== 'native';
    const phoneNumberReady = Boolean(business.twilioMobileNumber);

    const liveBookingReady =
      billingReady &&
      businessHoursReady &&
      aiReady &&
      servicesReady &&
      providersReady &&
      phoneNumberReady;

    const activationStatus = business.onboarding?.state || business.status;
    const requiresManualTwilioSetup =
      business.miraStatus === 'degraded' ||
      activationStatus === 'active_with_twilio_issue';

    return {
      businessId: business._id.toString(),
      status: activationStatus,
      activationStatus,
      setupStatus: {
        business: Boolean(
          business.onboarding?.setupStatus?.businessCreated,
        ),
        businessHours: businessHoursReady,
        billing: billingReady,
        miraStandard: Boolean(
          business.onboarding?.setupStatus?.miraStandardAccepted,
        ),
        activated: Boolean(business.onboarding?.setupStatus?.activated),
      },
      billing: {
        stripeCustomerId: business.billing?.stripeCustomerId ?? null,
        setupIntentId: business.billing?.setupIntentId ?? null,
        paymentMethodSaved: Boolean(
          business.billing?.defaultPaymentMethodId,
        ),
      },
      twilio: {
        provisioned: Boolean(business.twilioMobileNumber),
        requiresManualSetup: requiresManualTwilioSetup,
        phoneNumber: business.twilioMobileNumber ?? null,
      },
      liveBookingReady,
      requiresManualTwilioSetup,
      message: this.buildStatusMessage({
        activationStatus,
        billingReady,
        requiresManualTwilioSetup,
        liveBookingReady,
      }),
      tasks: {
        businessHours: businessHoursReady,
        billing: billingReady,
        aiSettings: aiReady,
        services: servicesReady,
        providers: providersReady,
        calendar: calendarReady,
        phoneNumber: phoneNumberReady,
      },
    };
  }

  private async requireSetupBusiness(
    user: UserDocument,
    businessId?: string,
  ): Promise<BusinessDocument> {
    const filter: Record<string, unknown> = {
      owner: user._id,
      'onboarding.source': 'setup_mira',
    };

    if (businessId) {
      if (!Types.ObjectId.isValid(businessId)) {
        throw new BadRequestException('Invalid businessId');
      }
      filter._id = new Types.ObjectId(businessId);
    }

    const business = await this.businessModel.findOne(filter).exec();
    if (!business) {
      throw new NotFoundException('Setup MIRA business not found');
    }

    return business;
  }

  private async resolveStripeCustomerId(
    business: BusinessDocument,
    cardholderName: string,
  ): Promise<string> {
    if (business.billing?.stripeCustomerId) {
      return business.billing.stripeCustomerId;
    }

    const created = await this.stripeService.createCustomer({
      email: business.email,
      name: cardholderName || business.name,
      metadata: {
        businessId: business._id.toString(),
        businessName: business.name,
        source: 'setup_mira',
      },
    });

    return created.customerId;
  }

  private buildDefaultBusinessHoursSchedule(): WeeklyDay[] {
    return [
      this.day(0, false, '09:00', '19:00'),
      this.day(1, true, '09:00', '19:00'),
      this.day(2, true, '09:00', '19:00'),
      this.day(3, true, '09:00', '19:00'),
      this.day(4, true, '09:00', '19:00'),
      this.day(5, true, '09:00', '19:00'),
      this.day(6, true, '09:00', '19:00'),
    ];
  }

  private day(
    day: number,
    enabled: boolean,
    open: string,
    close: string,
  ): WeeklyDay {
    return { day, enabled, open, close, breaks: [] };
  }

  private buildSetupStatus(params: {
    business: BusinessDocument;
    hasServices: boolean;
    hasProviders: boolean;
  }): SetupMiraStatusResponseDto['tasks'] {
    return {
      businessHours: Boolean(
        params.business.onboarding?.setupStatus?.businessHoursSeeded ||
          params.business.onboarding?.setupStatus?.availabilityConfigured,
      ),
      billing: Boolean(
        params.business.billing?.stripeCustomerId &&
          params.business.billing?.defaultPaymentMethodId &&
          params.business.billing?.billingAcknowledgedAt,
      ),
      aiSettings: Boolean(
        params.business.onboarding?.setupStatus?.aiSettingsCreated,
      ),
      services: params.hasServices,
      providers: params.hasProviders,
      calendar: params.business.calendar_provider !== 'native',
      phoneNumber: Boolean(params.business.twilioMobileNumber),
    };
  }

  private buildInitialBillingPeriod(): {
    periodStart: Date;
    periodEnd: Date;
  } {
    const periodStart = new Date();
    const periodEnd = new Date(periodStart);
    periodEnd.setMonth(periodEnd.getMonth() + 1);
    return { periodStart, periodEnd };
  }

  private async applySuccessfulActivationBusinessState(params: {
    business: BusinessDocument;
    subscriptionId: Types.ObjectId;
    customerId: string;
    paymentMethodId: string;
    paymentMethodCard?: {
      brand?: string;
      country?: string;
      expMonth?: number;
      expYear?: number;
      funding?: string;
      last4?: string;
    };
    setupIntent: {
      id: string;
      status?: string;
    };
    preferences: string[];
    billingAcknowledged: boolean;
    billingTermsVersion: string;
    miraStandardAccepted: boolean;
    miraStandardVersion: string;
  }): Promise<void> {
    await this.businessModel.updateOne(
      { _id: params.business._id },
      {
        $set: {
          status: 'active',
          isActive: true,
          activeSubscription: params.subscriptionId,
          miraStatus: 'active',
          'billing.stripeCustomerId': params.customerId,
          'billing.defaultPaymentMethodId': params.paymentMethodId,
          'billing.paymentMethodCard': params.paymentMethodCard,
          'billing.setupIntentId': params.setupIntent.id,
          'billing.setupIntentStatus': params.setupIntent.status,
          'billing.billingAcknowledgedAt': new Date(),
          'billing.billingTermsVersion': params.billingTermsVersion,
          'billing.autoChargeReadyAt': new Date(),
          'miraStandard.acceptedAt': params.miraStandardAccepted
            ? new Date()
            : undefined,
          'miraStandard.version': params.miraStandardVersion,
          'onboarding.source': params.business.onboarding?.source || 'setup_mira',
          'onboarding.ownerRole':
            params.business.onboarding?.ownerRole || 'owner',
          'onboarding.state': 'twilio_provisioning_pending',
          'onboarding.availabilityPreset':
            params.business.onboarding?.availabilityPreset,
          'onboarding.businessHoursSeededAt':
            params.business.onboarding?.businessHoursSeededAt,
          'onboarding.preferences': params.preferences,
          'onboarding.setupStatus.businessCreated': true,
          'onboarding.setupStatus.availabilityConfigured': true,
          'onboarding.setupStatus.businessHoursSeeded': true,
          'onboarding.setupStatus.aiSettingsCreated': true,
          'onboarding.setupStatus.billingMethodSaved': true,
          'onboarding.setupStatus.billingConsentAccepted':
            params.billingAcknowledged,
          'onboarding.setupStatus.miraStandardAccepted':
            params.miraStandardAccepted,
          'onboarding.setupStatus.activated': true,
          'onboarding.activatedAt': new Date(),
        },
      },
    );
  }

  private async persistVerifiedBillingForActivation(params: {
    businessId: Types.ObjectId;
    customerId: string;
    paymentMethodId: string;
    paymentMethodCard?: {
      brand?: string;
      country?: string;
      expMonth?: number;
      expYear?: number;
      funding?: string;
      last4?: string;
    };
    setupIntentId: string;
    setupIntentStatus?: string;
    billingAcknowledged: boolean;
    billingTermsVersion: string;
  }): Promise<void> {
    await this.businessModel.updateOne(
      { _id: params.businessId },
      {
        $set: {
          'billing.stripeCustomerId': params.customerId,
          'billing.defaultPaymentMethodId': params.paymentMethodId,
          'billing.paymentMethodCard': params.paymentMethodCard,
          'billing.setupIntentId': params.setupIntentId,
          'billing.setupIntentStatus': params.setupIntentStatus,
          'billing.billingAcknowledgedAt': params.billingAcknowledged
            ? new Date()
            : undefined,
          'billing.billingTermsVersion': params.billingTermsVersion,
          'billing.autoChargeReadyAt': new Date(),
          'onboarding.setupStatus.billingMethodSaved': true,
          'onboarding.setupStatus.billingConsentAccepted':
            params.billingAcknowledged,
        },
      },
    );
  }

  private async syncBusinessAfterSuccessfulActivation(params: {
    business: BusinessDocument;
    subscription: BusinessSubscriptionDocument;
  }): Promise<void> {
    const nextMiraStatus =
      params.subscription.twilioProvisioningStatus ===
      'manual_follow_up_required'
        ? 'degraded'
        : 'active';

    const update: Record<string, unknown> = {
      status: 'active',
      isActive: true,
      activeSubscription: params.subscription._id,
      miraStatus: nextMiraStatus,
      'onboarding.state':
        params.subscription.twilioProvisioningStatus ===
        'manual_follow_up_required'
          ? 'active_with_twilio_issue'
          : 'active',
      'onboarding.setupStatus.activated': true,
    };

    if (
      params.subscription.twilioProvisioningStatus === 'provisioned' &&
      params.subscription.twilioNumberProvisioned &&
      !params.business.twilioMobileNumber
    ) {
      update.twilioMobileNumber = params.subscription.twilioNumberProvisioned;
    }

    await this.businessModel
      .updateOne({ _id: params.business._id }, { $set: update })
      .exec();
  }

  private async findLatestActivationInvoice(
    businessId: Types.ObjectId,
    subscriptionId?: Types.ObjectId,
  ): Promise<BusinessInvoiceDocument | null> {
    return this.invoiceModel
      .findOne(
        subscriptionId
          ? {
              business: businessId,
              invoiceType: 'activation',
              $or: [
                { subscription: subscriptionId },
                {
                  'metadata.intendedSubscriptionId': String(subscriptionId),
                },
              ],
            }
          : {
              business: businessId,
              invoiceType: 'activation',
            },
      )
      .sort({ createdAt: -1, _id: -1 })
      .exec();
  }

  private mapTwilioProvisioningFromSubscription(
    subscription: BusinessSubscriptionDocument,
  ): {
    status: 'provisioned' | 'manual_follow_up_required';
    phoneNumber?: string | null;
    messagingServiceSid?: string | null;
    failureMessage?: string | null;
  } {
    return {
      status:
        subscription.twilioProvisioningStatus === 'provisioned'
          ? 'provisioned'
          : 'manual_follow_up_required',
      phoneNumber: subscription.twilioNumberProvisioned ?? null,
      messagingServiceSid: subscription.twilioMessagingServiceSid ?? null,
      failureMessage: subscription.twilioProvisioningError ?? null,
    };
  }

  private buildActivateResponse(params: {
    business: BusinessDocument;
    subscription: BusinessSubscriptionDocument;
    activationInvoice: BusinessInvoiceDocument;
    twilioProvisioning?: {
      status: 'provisioned' | 'manual_follow_up_required';
      phoneNumber?: string | null;
      messagingServiceSid?: string | null;
      failureMessage?: string | null;
    };
  }): SetupMiraActivateResponseDto {
    const activationPaymentSucceeded =
      params.subscription.activationPaymentStatus === 'succeeded';
    const twilioProvisioning =
      params.twilioProvisioning ??
      this.mapTwilioProvisioningFromSubscription(params.subscription);
    const twilioProvisioningSucceeded =
      twilioProvisioning.status === 'provisioned';
    const requiresManualTwilioSetup = !twilioProvisioningSucceeded;
    const businessActivated = params.business.status === 'active';
    const status =
      params.business.onboarding?.state ||
      (twilioProvisioningSucceeded ? 'active' : 'active_with_twilio_issue');

    return {
      status,
      businessId: params.business._id.toString(),
      billingSetupCompleted: Boolean(
        params.business.billing?.stripeCustomerId &&
          params.business.billing?.defaultPaymentMethodId &&
          params.business.billing?.billingAcknowledgedAt,
      ),
      activationPaymentSucceeded,
      businessActivated,
      twilioProvisioningSucceeded,
      requiresManualTwilioSetup,
      twilioPhoneNumber: twilioProvisioning.phoneNumber ?? null,
      message: this.buildActivationMessage({
        activationPaymentSucceeded,
        businessActivated,
        twilioProvisioningSucceeded,
        requiresManualTwilioSetup,
      }),
      business: {
        id: params.business._id.toString(),
        name: params.business.name,
        status: params.business.status,
        miraStatus: params.business.miraStatus || 'pending_setup',
      },
      subscription: {
        id: params.subscription._id.toString(),
        provider: 'local',
        status: params.subscription.status,
        planCode: MIRA_BASIC_BILLING.code,
        baseAmountCents: MIRA_BASIC_BILLING.baseAmountCents,
        providerSeatAmountCents: MIRA_BASIC_BILLING.providerSeatAmountCents,
        usageAmountCents: MIRA_BASIC_BILLING.confirmedBookingUsageAmountCents,
        currency: MIRA_BASIC_BILLING.currency,
        interval: MIRA_BASIC_BILLING.interval,
      },
      activationInvoice: {
        id: params.activationInvoice._id.toString(),
        status: params.activationInvoice.status,
        amountUsd: Number(
          params.activationInvoice.totals?.totalUsd ??
            ACTIVATION_CHARGE_AMOUNT_USD,
        ),
        paymentIntentId:
          params.activationInvoice.stripe?.paymentIntentId ?? null,
      },
      twilioProvisioning,
      redirectTo: '/dashboard',
    };
  }

  private buildActivationMessage(params: {
    activationPaymentSucceeded: boolean;
    businessActivated: boolean;
    twilioProvisioningSucceeded: boolean;
    requiresManualTwilioSetup: boolean;
  }): string {
    if (!params.activationPaymentSucceeded || !params.businessActivated) {
      return 'Activation is not complete yet.';
    }

    if (params.twilioProvisioningSucceeded) {
      return 'Your business is active and ready.';
    }

    if (params.requiresManualTwilioSetup) {
      return 'Your business is active, but phone setup still needs manual follow-up.';
    }

    return 'Your business is active.';
  }

  private buildStatusMessage(params: {
    activationStatus: string;
    billingReady: boolean;
    requiresManualTwilioSetup: boolean;
    liveBookingReady: boolean;
  }): string {
    if (params.activationStatus === 'activation_payment_processing') {
      return 'Activation payment is processing.';
    }

    if (params.activationStatus === 'activation_payment_failed') {
      return 'Activation payment failed. Please retry after resolving the payment issue.';
    }

    if (!params.billingReady) {
      return 'Billing setup is still required before activation can finish.';
    }

    if (params.requiresManualTwilioSetup) {
      return 'Your business is active, but phone setup still needs manual follow-up.';
    }

    if (params.liveBookingReady) {
      return 'Your business is active and ready for live booking.';
    }

    if (params.activationStatus === 'twilio_provisioning_pending') {
      return 'Your business is active and phone setup is still being completed.';
    }

    if (params.activationStatus === 'active') {
      return 'Your business is active.';
    }

    return 'Onboarding is still in progress.';
  }

  private resolveBillingPeriodForActivation(
    existingSubscription: BusinessSubscriptionDocument | null,
  ): {
    periodStart: Date;
    periodEnd: Date;
  } {
    if (
      existingSubscription?.currentPeriodStart &&
      existingSubscription?.currentPeriodEnd
    ) {
      return {
        periodStart: new Date(existingSubscription.currentPeriodStart),
        periodEnd: new Date(existingSubscription.currentPeriodEnd),
      };
    }

    return this.buildInitialBillingPeriod();
  }

  private async provisionTwilioForActivatedBusiness(params: {
    businessId: Types.ObjectId;
    subscriptionId: Types.ObjectId;
    businessName: string;
    alreadyProvisionedNumber?: string;
  }): Promise<{
    status: 'provisioned' | 'manual_follow_up_required';
    phoneNumber?: string | null;
    messagingServiceSid?: string | null;
    failureMessage?: string | null;
  }> {
    const existingNumber = params.alreadyProvisionedNumber?.trim();
    const messagingServiceSid =
      this.twilioService.getDefaultMessagingServiceSid() ?? null;

    if (existingNumber) {
      await this.businessChannelModel
        .updateMany(
          {
            business: params.businessId,
            provider: 'twilio',
            type: 'sms',
            phoneNumber: { $ne: existingNumber },
          },
          {
            $set: {
              status: 'disabled',
            },
          },
        )
        .exec();

      await this.businessChannelModel
        .findOneAndUpdate(
          {
            business: params.businessId,
            provider: 'twilio',
            type: 'sms',
            phoneNumber: existingNumber,
          },
          {
            $set: {
              status: 'active',
            },
            $setOnInsert: {
              business: params.businessId,
              provider: 'twilio',
              type: 'sms',
              phoneNumber: existingNumber,
            },
          },
          {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
          },
        )
        .exec();

      await this.subscriptionModel
        .updateOne(
          { _id: params.subscriptionId },
          {
            $set: {
              twilioProvisioningStatus: 'provisioned',
              twilioProvisionedAt: new Date(),
              twilioNumberProvisioned: existingNumber,
              twilioMessagingServiceSid: messagingServiceSid,
              ...(messagingServiceSid ? { campaignLinkedAt: new Date() } : {}),
              twilioProvisioningError: null,
            },
          },
        )
        .exec();

      return {
        status: 'provisioned',
        phoneNumber: existingNumber,
        messagingServiceSid,
      };
    }

    if (!messagingServiceSid) {
      const failureMessage =
        'Twilio provisioning is not fully configured because TWILIO_MESSAGING_SERVICE_SID is missing.';

      this.logger.warn(
        `Twilio provisioning requires follow-up for business ${params.businessId.toString()}: ${failureMessage}`,
      );

      await this.subscriptionModel
        .updateOne(
          { _id: params.subscriptionId },
          {
            $set: {
              twilioProvisioningStatus: 'manual_follow_up_required',
              twilioProvisioningError: failureMessage,
              twilioMessagingServiceSid: null,
            },
          },
        )
        .exec();

      return {
        status: 'manual_follow_up_required',
        phoneNumber: null,
        messagingServiceSid: null,
        failureMessage,
      };
    }

    try {
      const provisioned = await this.twilioService.provisionBusinessNumber({
        friendlyName: `${params.businessName} - Mira`,
        countryCode:
          process.env.TWILIO_PROVISIONING_COUNTRY_CODE?.trim() || 'US',
        areaCode: process.env.TWILIO_PROVISIONING_AREA_CODE?.trim() || undefined,
        messagingServiceSid,
      });

      await this.businessModel
        .updateOne(
          { _id: params.businessId },
          {
            $set: {
              twilioMobileNumber: provisioned.phoneNumber,
            },
          },
        )
        .exec();

      await this.businessChannelModel
        .updateMany(
          {
            business: params.businessId,
            provider: 'twilio',
            type: 'sms',
            phoneNumber: { $ne: provisioned.phoneNumber },
          },
          {
            $set: {
              status: 'disabled',
            },
          },
        )
        .exec();

      await this.businessChannelModel
        .findOneAndUpdate(
          {
            business: params.businessId,
            provider: 'twilio',
            type: 'sms',
            phoneNumber: provisioned.phoneNumber,
          },
          {
            $set: {
              providerSid: provisioned.phoneNumberSid,
              status: 'active',
            },
            $setOnInsert: {
              business: params.businessId,
              provider: 'twilio',
              type: 'sms',
              phoneNumber: provisioned.phoneNumber,
            },
          },
          {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
          },
        )
        .exec();

      await this.subscriptionModel
        .updateOne(
          { _id: params.subscriptionId },
          {
            $set: {
              twilioProvisioningStatus: 'provisioned',
              twilioProvisionedAt: new Date(),
              twilioNumberProvisioned: provisioned.phoneNumber,
              twilioPhoneNumberSid: provisioned.phoneNumberSid,
              twilioMessagingServiceSid: provisioned.messagingServiceSid,
              ...(provisioned.messagingServiceSid
                ? { campaignLinkedAt: new Date() }
                : {}),
              twilioProvisioningError: null,
            },
          },
        )
        .exec();

      return {
        status: 'provisioned',
        phoneNumber: provisioned.phoneNumber,
        messagingServiceSid: provisioned.messagingServiceSid ?? null,
      };
    } catch (error) {
      const failureMessage =
        error instanceof Error ? error.message : 'Unknown Twilio provisioning error';

      this.logger.warn(
        `Twilio provisioning requires follow-up for business ${params.businessId.toString()}: ${failureMessage}`,
      );

      await this.subscriptionModel
        .updateOne(
          { _id: params.subscriptionId },
          {
            $set: {
              twilioProvisioningStatus: 'manual_follow_up_required',
              twilioProvisioningError: failureMessage,
              twilioMessagingServiceSid: messagingServiceSid,
            },
          },
        )
        .exec();

      return {
        status: 'manual_follow_up_required',
        phoneNumber: null,
        messagingServiceSid,
        failureMessage,
      };
    }
  }

  private async findReusableLocalSubscription(
    businessId: Types.ObjectId,
  ): Promise<BusinessSubscriptionDocument | null> {
    return this.subscriptionModel
      .findOne({
        business: businessId,
        status: { $in: LIVE_LOCAL_SUBSCRIPTION_STATUSES },
        'metadata.source': 'setup_mira',
      })
      .sort({ currentPeriodStart: -1, createdAt: -1, _id: -1 })
      .exec();
  }

  private async retireDuplicateLocalSubscriptions(
    businessId: Types.ObjectId,
    keepSubscriptionId: Types.ObjectId,
  ): Promise<void> {
    await this.subscriptionModel
      .updateMany(
        {
          business: businessId,
          _id: { $ne: keepSubscriptionId },
          status: { $in: LIVE_LOCAL_SUBSCRIPTION_STATUSES },
          'metadata.source': 'setup_mira',
        },
        {
          $set: {
            status: 'canceled',
            cancelAtPeriodEnd: false,
            canceledAt: new Date(),
          },
        },
      )
      .exec();
  }
}
