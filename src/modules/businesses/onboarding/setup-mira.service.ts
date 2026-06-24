import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthService } from '../../../auth/auth.service';
import { SetupMiraRegisterUserDto, SetupMiraBusinessDto, SetupMiraAvailabilityDto, SetupMiraBillingSetupIntentDto, SetupMiraActivateDto, SetupMiraBusinessResponseDto, SetupMiraBillingSetupIntentResponseDto, SetupMiraActivateResponseDto, SetupMiraStatusResponseDto } from './dto/setup-mira.dto';
import { User, UserDocument } from '../../users/schemas/user.schema';
import { Business, BusinessDocument } from '../schemas/business.schema';
import { BusinessHours, BusinessHoursDocument } from '../schemas/business-hours.schema';
import { AISettings, AISettingsDocument } from '../schemas/ai-settings.schema';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import { Service, ServiceDocument } from '../../services/schemas/service.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionDocument,
  BUSINESS_SUBSCRIPTION_STATUSES,
} from '../schemas/subscription.schema';
import { StripeService } from '../../../integrations/stripe/stripe.service';
import { AuditLogsService } from '../../../shared/services/audit-logs.service';
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCES,
  AUDIT_SOURCES,
} from '../../../shared/constants/audit.constants';

const MIRA_BASIC_BILLING = {
  code: 'mira_basic',
  name: 'MIRA Basic',
  baseAmountCents: 0,
  providerSeatAmountCents: 5000,
  confirmedBookingUsageAmountCents: 75,
  currency: 'usd',
  interval: 'month',
} as const;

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
    @InjectModel(AISettings.name)
    private readonly aiSettingsModel: Model<AISettingsDocument>,
    @InjectModel(Member.name) private readonly memberModel: Model<MemberDocument>,
    @InjectModel(Service.name) private readonly serviceModel: Model<ServiceDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
    private readonly stripeService: StripeService,
    private readonly auditLogsService: AuditLogsService,
    private readonly configService: ConfigService,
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

    const weekly = this.buildWeeklySchedule(dto.availability);
    const onboardingStatus = {
      businessCreated: true,
      availabilityConfigured: true,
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
        availabilityPreset: dto.availability.preset,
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
            availabilityPreset: dto.availability.preset,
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
        availabilityPreset: dto.availability.preset,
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
      availability: {
        preset: dto.availability.preset,
        timezone: dto.availability.timezone,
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
    const priceId = this.configService
      .get<string>('STRIPE_MIRA_BASIC_PRICE_ID')
      ?.trim();

    if (!priceId) {
      throw new BadRequestException(
        'STRIPE_MIRA_BASIC_PRICE_ID is not configured',
      );
    }

    await this.stripeService.setCustomerDefaultPaymentMethod(
      customerId,
      paymentMethodId,
    );

    const subscriptionResult = await this.stripeService.createSubscription({
      customerId,
      paymentMethodId,
      priceId,
      metadata: {
        businessId: business._id.toString(),
        businessName: business.name,
        source: 'setup_mira',
      },
    });

    const paymentMethodCard =
      setupIntent.paymentMethodCard ||
      business.billing?.paymentMethodCard ||
      undefined;

    const subscriptionStatus = this.normalizeSubscriptionStatus(
      subscriptionResult.status,
    );

    const subscription = await this.subscriptionModel.create({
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
        subscriptionId: subscriptionResult.subscriptionId,
        basePriceId: priceId,
        paymentMethodId,
        paymentMethodType: setupIntent.paymentMethodType,
        paymentMethodCard,
        setupIntentId: setupIntent.id,
        setupFutureUsage: 'off_session',
        autoChargeReadyAt: new Date(),
      },
      currentPeriodStart: subscriptionResult.currentPeriodStart,
      currentPeriodEnd: subscriptionResult.currentPeriodEnd,
      metadata: {
        source: 'setup_mira',
      },
    });

    await this.businessModel.updateOne(
      { _id: business._id },
      {
        $set: {
          status: 'active',
          isActive: true,
          activeSubscription: subscription._id,
          billing: {
            ...(business.billing || {}),
            stripeCustomerId: customerId,
            defaultPaymentMethodId: paymentMethodId,
            paymentMethodCard,
            setupIntentId: setupIntent.id,
            setupIntentStatus: setupIntent.status,
            billingAcknowledgedAt: new Date(),
            billingTermsVersion: dto.billing.billingTermsVersion,
            autoChargeReadyAt: new Date(),
          },
          miraStandard: {
            acceptedAt: dto.miraStandard.accepted ? new Date() : undefined,
            version: dto.miraStandard.version,
          },
          miraStatus: 'active',
          onboarding: {
            ...(business.onboarding || {}),
            ownerRole: business.onboarding?.ownerRole || 'owner',
            preferences: dto.preferences,
            setupStatus: {
              businessCreated: true,
              availabilityConfigured: true,
              aiSettingsCreated: true,
              billingMethodSaved: true,
              billingConsentAccepted: dto.billing.billingAcknowledged,
              miraStandardAccepted: dto.miraStandard.accepted,
              activated: true,
            },
            activatedAt: new Date(),
          },
        },
      },
    );

    this.auditLogsService.log({
      business: business._id,
      user: user._id,
      actorType: 'user',
      action: AUDIT_ACTIONS.setupMiraActivated,
      resource: AUDIT_RESOURCES.subscription,
      resourceId: subscription._id,
      after: {
        businessStatus: 'active',
        subscriptionStatus,
        stripeCustomerId: customerId,
        paymentMethodId,
      },
      source: AUDIT_SOURCES.onboarding,
    });

    return {
      business: {
        id: business._id.toString(),
        name: business.name,
        status: 'active',
        miraStatus: 'active',
      },
      subscription: {
        id: subscription._id.toString(),
        provider: 'stripe',
        status: subscription.status,
        planCode: MIRA_BASIC_BILLING.code,
        baseAmountCents: MIRA_BASIC_BILLING.baseAmountCents,
        providerSeatAmountCents: MIRA_BASIC_BILLING.providerSeatAmountCents,
        usageAmountCents: MIRA_BASIC_BILLING.confirmedBookingUsageAmountCents,
        currency: MIRA_BASIC_BILLING.currency,
        interval: MIRA_BASIC_BILLING.interval,
      },
      redirectTo: '/dashboard',
    };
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

    const availabilityReady = Boolean(
      business.onboarding?.setupStatus?.availabilityConfigured,
    );
    const aiReady = Boolean(
      business.onboarding?.setupStatus?.aiSettingsCreated,
    );
    const servicesReady = hasServices > 0;
    const providersReady = hasProviders > 0;
    const calendarReady = business.calendar_provider !== 'native';
    const phoneNumberReady = Boolean(business.twilio?.mobileNumber);

    const liveBookingReady =
      billingReady &&
      availabilityReady &&
      aiReady &&
      servicesReady &&
      providersReady &&
      phoneNumberReady;

    return {
      businessId: business._id.toString(),
      activationStatus: business.status,
      liveBookingReady,
      tasks: {
        billing: billingReady,
        availability: availabilityReady,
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

  private buildWeeklySchedule(
    availability: SetupMiraAvailabilityDto,
  ): WeeklyDay[] {
    if (availability.preset === 'custom') {
      if (!availability.weekly?.length) {
        throw new BadRequestException(
          'Custom availability requires a weekly schedule',
        );
      }

      return availability.weekly.map((day) => ({
        day: day.day,
        enabled: day.enabled ?? true,
        open: day.open,
        close: day.close,
        breaks: day.breaks || [],
      }));
    }

    return this.getPresetSchedule(availability.preset);
  }

  private getPresetSchedule(
    preset: SetupMiraAvailabilityDto['preset'],
  ): WeeklyDay[] {
    if (preset === 'standard') {
      return [
        this.day(0, false, '09:00', '18:00'),
        this.day(1, true, '09:00', '18:00'),
        this.day(2, true, '09:00', '18:00'),
        this.day(3, true, '09:00', '18:00'),
        this.day(4, true, '09:00', '18:00'),
        this.day(5, true, '09:00', '18:00'),
        this.day(6, true, '10:00', '15:00'),
      ];
    }

    if (preset === 'extended') {
      return [
        this.day(0, false, '09:00', '19:00'),
        this.day(1, true, '09:00', '19:00'),
        this.day(2, true, '09:00', '19:00'),
        this.day(3, true, '09:00', '19:00'),
        this.day(4, true, '09:00', '19:00'),
        this.day(5, true, '09:00', '18:00'),
        this.day(6, true, '09:00', '17:00'),
      ];
    }

    return [
      this.day(0, false, '10:00', '15:00'),
      this.day(1, false, '10:00', '18:00'),
      this.day(2, true, '10:00', '18:00'),
      this.day(3, true, '10:00', '18:00'),
      this.day(4, true, '10:00', '18:00'),
      this.day(5, true, '10:00', '17:00'),
      this.day(6, true, '10:00', '15:00'),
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
      billing: Boolean(
        params.business.billing?.stripeCustomerId &&
          params.business.billing?.defaultPaymentMethodId &&
          params.business.billing?.billingAcknowledgedAt,
      ),
      availability: Boolean(
        params.business.onboarding?.setupStatus?.availabilityConfigured,
      ),
      aiSettings: Boolean(
        params.business.onboarding?.setupStatus?.aiSettingsCreated,
      ),
      services: params.hasServices,
      providers: params.hasProviders,
      calendar: params.business.calendar_provider !== 'native',
      phoneNumber: Boolean(params.business.twilio?.mobileNumber),
    };
  }

  private normalizeSubscriptionStatus(
    status?: string,
  ): (typeof BUSINESS_SUBSCRIPTION_STATUSES)[number] {
    if (!status) {
      return 'active';
    }

    const allowedStatuses = BUSINESS_SUBSCRIPTION_STATUSES as readonly string[];
    if (allowedStatuses.includes(status)) {
      return status as (typeof BUSINESS_SUBSCRIPTION_STATUSES)[number];
    }

    if (status === 'trialing') {
      return 'trialing';
    }

    return 'active';
  }
}
