import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Service,
  ServiceDocument,
} from '../../services/schemas/service.schema';
import {
  Category,
  CategoryDocument,
} from '../../categories/schemas/category.schema';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import { BusinessContextBuilder } from './builders/business-context.builder';
import { KnowledgeBaseBuilder } from './builders/knowledge-base.builder';
import { CustomerContextBuilder } from './builders/customer-context.builder';
import { ContextCacheService } from './cache/context-cache.service';

export interface MiraContext {
  business: {
    name: string;
    business_type: string;
    description?: string;
    timezone: string;
    currency: string;
    email: string;
    mobile_number: string;
    calendarProvider: 'native' | 'square';
    integrations?: {
      square?: {
        connected: boolean;
        locationId?: string;
        merchantId?: string;
        environment?: string;
      };
    };
    address?: {
      street?: string;
      city?: string;
      state?: string;
      zip?: string;
      country?: string;
    };
  };
  aiSettings: {
    greetingMessage?: string;
    fallbackMessage?: string;
    tone: string;
    responseLength: string;
    useEmojis: boolean;
    alwaysGreetByName: boolean;
    askForPaymentBeforeConfirm: boolean;
    cancellationPolicyText?: string;
    customPrompt?: string;
  };
  businessHours: {
    weekly: Array<{
      day: number;
      enabled: boolean;
      open: string;
      close: string;
      breaks?: Array<{
        label?: string;
        start?: string;
        end?: string;
      }>;
    }>;
  };
  knowledgeBase: {
    faqs: Array<{ title: string; content: string; tags?: string[] }>;
    policies: Array<{ title: string; content: string; tags?: string[] }>;
    serviceInfo: Array<{ title: string; content: string; tags?: string[] }>;
    custom: Array<{ title: string; content: string; tags?: string[] }>;
  };
  services: Array<{
    _id: string;
    name: string;
    price: number;
    durationMins: number;
    description?: string;
    currency: string;
    category?: {
      _id: string;
      name: string;
    } | null;
  }>;
  categories: Array<{
    _id: string;
    name: string;
    description?: string;
  }>;
  providers: Array<{
    _id: string;
    name: string;
    role: string;
    isBookableProvider: boolean;
    serviceIds: string[];
    bookingPriority: number;
    squareTeamMemberId?: string;
  }>;
  customer?: {
    _id: string;
    name: string;
    email?: string;
    stripe?: {
      customerId?: string;
      defaultPaymentMethodId?: string;
      brand?: string;
      last4?: string;
    };
    hasSavedBookingCard?: boolean;
    preferences?: string[];
    tags?: string[];
    totalVisits: number;
    lastVisit?: Date;
    totalAmountSpent: number;
    tone?: string;
    preferredTimeWindow?: string;
    preferredService?: string;
    preferredStaff?: string;
    preferredContactMethod?: string;
    communicationStyle?: string;
    bookingLeadTime?: string;
    budgetPreference?: string;
    preferredDays?: string[];
    visitGoals?: string[];
    avoidNotes?: string[];
    memoryNotes?: string[];
    inferredNeeds?: string[];
    painPoints?: string[];
    objections?: string[];
    decisionDrivers?: string[];
    engagementLevel?: string;
    bookingInsights?: {
      lastServiceBooked?: string;
      mostFrequentService?: string;
      serviceFrequencyMap?: Record<string, number>;
      preferredCategory?: string;
      categoryFrequencyMap?: Record<string, number>;
      serviceConsistencyScore?: number;
      categoryConsistencyScore?: number;
      lastBookingStatus?: string;
    };
    recentBookings?: Array<{
      bookingId: string;
      serviceName?: string;
      providerName?: string;
      startAt: string;
      endAt: string;
      status: string;
      paymentStatus?: string;
      amount?: number;
      currency?: string;
    }>;
  };
  currentDateTime: string;
}

@Injectable()
export class ContextService {
  private readonly logger = new Logger(ContextService.name);
  private readonly CONTEXT_TTL_MS = 3600000;
  private readonly inFlightBuilds = new Map<string, Promise<MiraContext>>();

  constructor(
    @InjectModel(Service.name) private serviceModel: Model<ServiceDocument>,
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    private businessContextBuilder: BusinessContextBuilder,
    private knowledgeBaseBuilder: KnowledgeBaseBuilder,
    private customerContextBuilder: CustomerContextBuilder,
    private cacheService: ContextCacheService,
  ) {}

  async buildContext(
    businessId: Types.ObjectId,
    customerId?: Types.ObjectId,
  ): Promise<MiraContext> {
    const cacheKey = `${businessId.toString()}-${customerId?.toString() || 'none'}`;

    // Try to get from cache
    const cached = this.cacheService.get<MiraContext>(cacheKey);
    if (cached) {
      this.logger.log(`Context cache hit for ${cacheKey}`);
      return this.withFreshTime(cached);
    }

    const inFlight = this.inFlightBuilds.get(cacheKey);
    if (inFlight) {
      this.logger.log(`Context cache in-flight hit for ${cacheKey}`);
      const shared = await inFlight;
      return this.withFreshTime(shared);
    }

    this.logger.log(
      `Building context for business: ${businessId.toString()}, customer: ${customerId?.toString() || 'none'}`,
    );

    const buildPromise = (async (): Promise<MiraContext> => {
      // Build context in parallel
      const [
        businessContext,
        knowledgeBase,
        services,
        categories,
        providers,
        customer,
      ] = await Promise.all([
          this.businessContextBuilder.build(businessId),
          this.knowledgeBaseBuilder.build(businessId),
          this.serviceModel
            .find({ business: businessId, isActive: true })
            .populate('category', 'name description')
            .select('name price durationMins description currency category')
            .lean()
            .exec(),
          this.categoryModel
            .find({ business: businessId })
            .select('name description')
            .sort({ name: 1 })
            .lean()
            .exec(),
          this.memberModel
            .find({
              business: businessId,
              status: 'active',
              role: { $in: ['owner', 'manager', 'staff', 'provider'] },
              isBookableProvider: { $ne: false },
            })
            .populate('user', 'name email')
            .select(
              'user role isBookableProvider providerDisplayName serviceIds bookingPriority squareTeamMemberId',
            )
            .sort({ bookingPriority: 1, createdAt: 1 })
            .lean()
            .exec(),
          customerId
            ? this.customerContextBuilder.build(customerId, businessId)
            : Promise.resolve(null),
        ]);

      const mappedServices = services.map((s) => {
        const category =
          s.category &&
          typeof s.category === 'object' &&
          '_id' in s.category &&
          'name' in s.category
            ? {
                _id: String(s.category._id),
                name: String(s.category.name),
              }
            : null;

        return {
          _id: s._id.toString(),
          name: s.name,
          price: s.price,
          durationMins: s.durationMins,
          description: s.description,
          currency: s.currency || 'USD',
          category,
        };
      });

      const context: MiraContext = {
        ...businessContext,
        knowledgeBase,
        services: mappedServices,
        categories: categories.map((c) => ({
          _id: c._id.toString(),
          name: c.name,
          description: c.description,
        })),
        providers: providers
          .map((provider) => {
            const user =
              provider.user &&
              typeof provider.user === 'object' &&
              '_id' in provider.user
                ? (provider.user as {
                    _id: Types.ObjectId;
                    name?: string;
                  })
                : null;
            const userName = user?.name;
            if (!userName && !provider.providerDisplayName) {
              return null;
            }

            return {
              _id: provider._id.toString(),
              name: provider.providerDisplayName || userName || 'Provider',
              role: provider.role,
              isBookableProvider: provider.isBookableProvider !== false,
              serviceIds: (provider.serviceIds ?? []).map((serviceId) =>
                serviceId.toString(),
              ),
              bookingPriority: provider.bookingPriority ?? 100,
              squareTeamMemberId: provider.squareTeamMemberId,
            };
          })
          .filter((provider): provider is NonNullable<typeof provider> =>
            Boolean(provider),
          ),
        customer: customer || undefined,
        currentDateTime: new Date().toISOString(),
      };

      // Cache the context (1 hour TTL)
      this.cacheService.set(cacheKey, context, this.CONTEXT_TTL_MS);
      return context;
    })();

    this.inFlightBuilds.set(cacheKey, buildPromise);
    try {
      const built = await buildPromise;
      return this.withFreshTime(built);
    } finally {
      this.inFlightBuilds.delete(cacheKey);
    }
  }

  clearCache(businessId?: Types.ObjectId, customerId?: Types.ObjectId) {
    if (businessId) {
      const pattern = customerId
        ? `${businessId.toString()}-${customerId.toString()}`
        : businessId.toString();
      this.cacheService.clear(pattern);
      const inFlightKeys = Array.from(this.inFlightBuilds.keys()).filter((k) =>
        k.includes(pattern),
      );
      inFlightKeys.forEach((k) => this.inFlightBuilds.delete(k));
      this.logger.log(`Cleared context cache for ${pattern}`);
    } else {
      this.cacheService.clear();
      this.inFlightBuilds.clear();
      this.logger.log('Cleared all context cache');
    }
  }

  private withFreshTime(context: MiraContext): MiraContext {
    return {
      ...context,
      currentDateTime: new Date().toISOString(),
    };
  }
}
