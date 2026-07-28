import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Business,
  BusinessDocument,
} from '../businesses/schemas/business.schema';
import {
  BusinessChannel,
  BusinessChannelDocument,
} from '../businesses/schemas/business-channel.schema';
import {
  Service,
  ServiceDocument,
} from '../services/schemas/service.schema';
import { Member, MemberDocument } from '../users/schemas/member.schema';

export type CentralMarketplaceBusinessCandidate = {
  businessId: string;
  serviceId: string;
  businessName: string;
  businessType?: string | null;
  serviceName: string;
  servicePrice?: number | null;
  serviceDurationMins?: number | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  providerCount: number;
  providerIds: string[];
  providerNames: string[];
  score: number;
  reasons: string[];
};

export type CentralMarketplaceBrowseBusiness = {
  businessId: string;
  businessName: string;
  businessType?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  providerCount: number;
  serviceCount: number;
  sampleProviderNames: string[];
  sampleServiceNames: string[];
};

export type CentralMarketplaceProviderMatch = {
  memberId: string;
  businessId: string;
  providerName: string;
  serviceIds: string[];
};

export type CentralMarketplaceBusinessProfile = {
  businessId: string;
  businessName: string;
  businessType?: string | null;
  description?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  website?: string | null;
  contactNumber?: string | null;
  services: Array<{
    serviceId: string;
    name: string;
    price?: number | null;
    durationMins?: number | null;
  }>;
  providers: Array<{
    memberId: string;
    name: string;
    serviceIds: string[];
  }>;
};

export type CentralMarketplaceProviderProfile = {
  memberId: string;
  providerName: string;
  businessId: string;
  businessName: string;
  businessType?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  contactNumber?: string | null;
  services: Array<{
    serviceId: string;
    name: string;
    price?: number | null;
    durationMins?: number | null;
  }>;
};

export type CentralMarketplaceServiceMatch = {
  serviceId: string;
  businessId: string;
  serviceName: string;
  description?: string | null;
};

export type CentralMarketplaceSearchCriteria = {
  service?: string;
  location?: string;
  preferredTime?: string;
  providerPreference?: string;
  budgetPreference?: string;
  businessTypePreference?: string;
  targetBusinessName?: string;
  targetProviderName?: string;
};

@Injectable()
export class CentralMarketplaceService {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(BusinessChannel.name)
    private readonly businessChannelModel: Model<BusinessChannelDocument>,
    @InjectModel(Service.name)
    private readonly serviceModel: Model<ServiceDocument>,
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
  ) {}

  async browseMarketplaceBusinesses(
    options?: { limit?: number },
  ): Promise<CentralMarketplaceBrowseBusiness[]> {
    const limit = options?.limit ?? 4;

    const businesses = await this.businessModel
      .find({
        status: { $nin: ['suspended', 'churned'] },
        isActive: { $ne: false },
      })
      .select('name business_type address')
      .sort({ name: 1 })
      .lean()
      .exec();

    if (businesses.length === 0) {
      return [];
    }

    const businessIds = businesses
      .map((business) => this.toStringId(business._id))
      .filter((value): value is string => !!value);

    if (businessIds.length === 0) {
      return [];
    }

    const objectIds = businessIds.map((id) => new Types.ObjectId(id));

    const [providerDocs, serviceDocs] = await Promise.all([
      this.memberModel
        .find({
          business: { $in: objectIds },
          status: 'active',
          isBookableProvider: { $ne: false },
        })
        .select('business providerDisplayName')
        .lean()
        .exec(),
      this.serviceModel
        .find({
          business: { $in: objectIds },
          isActive: true,
        })
        .select('business name')
        .lean()
        .exec(),
    ]);

    const providerMap = new Map<string, string[]>();
    for (const provider of providerDocs) {
      const businessId = this.toStringId(provider.business);
      if (!businessId) {
        continue;
      }

      const names = providerMap.get(businessId) ?? [];
      names.push((provider.providerDisplayName || 'Provider').trim() || 'Provider');
      providerMap.set(businessId, names);
    }

    const serviceMap = new Map<string, string[]>();
    for (const service of serviceDocs) {
      const businessId = this.toStringId(service.business);
      if (!businessId) {
        continue;
      }

      const names = serviceMap.get(businessId) ?? [];
      names.push(service.name);
      serviceMap.set(businessId, names);
    }

    const browseBusinesses: CentralMarketplaceBrowseBusiness[] = [];

    for (const business of businesses) {
      const businessId = this.toStringId(business._id);
      if (!businessId) {
        continue;
      }

      const providerNames = Array.from(
        new Set(providerMap.get(businessId) ?? []),
      );
      const serviceNames = Array.from(
        new Set(serviceMap.get(businessId) ?? []),
      );

      browseBusinesses.push({
        businessId,
        businessName: business.name,
        businessType: business.business_type ?? null,
        city: business.address?.city ?? null,
        state: business.address?.state ?? null,
        country: business.address?.country ?? null,
        providerCount: providerNames.length,
        serviceCount: serviceNames.length,
        sampleProviderNames: providerNames.slice(0, 3),
        sampleServiceNames: serviceNames.slice(0, 4),
      });
    }

    return browseBusinesses
      .sort((left, right) => {
        if (right.providerCount !== left.providerCount) {
          return right.providerCount - left.providerCount;
        }

        if (right.serviceCount !== left.serviceCount) {
          return right.serviceCount - left.serviceCount;
        }

        return left.businessName.localeCompare(right.businessName);
      })
      .slice(0, limit);
  }

  async getMarketplaceBusinessProfile(params: {
    businessId?: string;
    businessName?: string;
  }): Promise<CentralMarketplaceBusinessProfile | null> {
    const business = await this.findMarketplaceBusiness(params);
    if (!business) {
      return null;
    }

    const businessId = this.toStringId(business._id);
    const objectId = new Types.ObjectId(businessId);

    const [services, providers, channel] = await Promise.all([
      this.serviceModel
        .find({
          business: objectId,
          isActive: true,
        })
        .select('name price durationMins')
        .sort({ name: 1 })
        .lean()
        .exec(),
      this.memberModel
        .find({
          business: objectId,
          status: 'active',
          isBookableProvider: { $ne: false },
        })
        .select('providerDisplayName serviceIds')
        .sort({ providerDisplayName: 1 })
        .lean()
        .exec(),
      this.businessChannelModel
        .findOne({
          business: objectId,
          type: 'sms',
          provider: 'twilio',
          status: 'active',
        })
        .select('phoneNumber')
        .lean()
        .exec(),
    ]);

    return {
      businessId,
      businessName: business.name,
      businessType: business.business_type ?? null,
      description: business.description ?? null,
      city: business.address?.city ?? null,
      state: business.address?.state ?? null,
      country: business.address?.country ?? null,
      website: business.website ?? null,
      contactNumber: channel?.phoneNumber ?? business.twilioMobileNumber ?? null,
      services: services.map((service) => ({
        serviceId: this.toStringId(service._id),
        name: service.name,
        price: typeof service.price === 'number' ? service.price : null,
        durationMins:
          typeof service.durationMins === 'number'
            ? service.durationMins
            : null,
      })),
      providers: providers.map((provider) => ({
        memberId: this.toStringId(provider._id),
        name: (provider.providerDisplayName || 'Provider').trim() || 'Provider',
        serviceIds: (provider.serviceIds ?? []).map((id) => this.toStringId(id)),
      })),
    };
  }

  async getMarketplaceProviderProfile(params: {
    providerId?: string;
    providerName?: string;
    businessId?: string;
    businessName?: string;
  }): Promise<CentralMarketplaceProviderProfile | null> {
    const providerQuery: Record<string, unknown> = {
      status: 'active',
      isBookableProvider: { $ne: false },
    };

    if (params.providerId && Types.ObjectId.isValid(params.providerId)) {
      providerQuery._id = new Types.ObjectId(params.providerId);
    } else if (params.providerName) {
      providerQuery.providerDisplayName = this.buildRegex(params.providerName);
    }

    if (params.businessId && Types.ObjectId.isValid(params.businessId)) {
      providerQuery.business = new Types.ObjectId(params.businessId);
    }

    const provider = await this.memberModel
      .findOne(providerQuery)
      .select('business providerDisplayName serviceIds')
      .lean()
      .exec();

    if (!provider) {
      return null;
    }

    const business = await this.findMarketplaceBusiness({
      businessId: this.toStringId(provider.business),
      businessName: params.businessName,
    });

    if (!business) {
      return null;
    }

    const businessId = this.toStringId(business._id);
    const serviceIds = (provider.serviceIds ?? [])
      .map((id) => this.toStringId(id))
      .filter(Boolean)
      .map((id) => new Types.ObjectId(id));

    const [services, channel] = await Promise.all([
      this.serviceModel
        .find({
          _id: { $in: serviceIds },
          isActive: true,
        })
        .select('name price durationMins')
        .sort({ name: 1 })
        .lean()
        .exec(),
      this.businessChannelModel
        .findOne({
          business: new Types.ObjectId(businessId),
          type: 'sms',
          provider: 'twilio',
          status: 'active',
        })
        .select('phoneNumber')
        .lean()
        .exec(),
    ]);

    return {
      memberId: this.toStringId(provider._id),
      providerName:
        (provider.providerDisplayName || 'Provider').trim() || 'Provider',
      businessId,
      businessName: business.name,
      businessType: business.business_type ?? null,
      city: business.address?.city ?? null,
      state: business.address?.state ?? null,
      country: business.address?.country ?? null,
      contactNumber: channel?.phoneNumber ?? business.twilioMobileNumber ?? null,
      services: services.map((service) => ({
        serviceId: this.toStringId(service._id),
        name: service.name,
        price: typeof service.price === 'number' ? service.price : null,
        durationMins:
          typeof service.durationMins === 'number'
            ? service.durationMins
            : null,
      })),
    };
  }

  async searchMarketplaceBusinesses(
    criteria: CentralMarketplaceSearchCriteria,
    options?: { limit?: number },
  ): Promise<CentralMarketplaceBusinessCandidate[]> {
    const serviceRegex = this.buildRegex(criteria.service);
    const locationRegex = this.buildRegex(criteria.location);
    const providerRegex = this.buildRegex(
      criteria.targetProviderName ?? criteria.providerPreference,
    );
    const businessTypeRegex = this.buildRegex(criteria.businessTypePreference);
    const targetBusinessRegex = this.buildRegex(criteria.targetBusinessName);
    const limit = options?.limit ?? 5;

    const serviceQuery: Record<string, unknown> = {
      isActive: true,
    };
    if (serviceRegex) {
      serviceQuery.$or = [
        { name: serviceRegex },
        { description: serviceRegex },
      ];
    }

    const serviceDocs = await this.serviceModel
      .find(serviceQuery)
      .select('business name description durationMins price currency')
      .lean()
      .exec();

    if (serviceDocs.length === 0) {
      return [];
    }

    const businessIds = Array.from(
      new Set(
        serviceDocs
          .map((service) => this.toStringId(service.business))
          .filter(Boolean),
      ),
    ).map((id) => new Types.ObjectId(id));

    const businessQuery: Record<string, unknown> = {
      _id: { $in: businessIds },
      status: { $nin: ['suspended', 'churned'] },
    };
    if (locationRegex) {
      businessQuery.$or = [
        { name: locationRegex },
        { business_type: locationRegex },
        { 'address.city': locationRegex },
        { 'address.state': locationRegex },
        { 'address.country': locationRegex },
      ];
    }
    if (targetBusinessRegex) {
      businessQuery.name = targetBusinessRegex;
    }

    const businesses = await this.businessModel
      .find(businessQuery)
      .select('name business_type address status miraStatus isActive')
      .lean()
      .exec();

    if (businesses.length === 0) {
      return [];
    }

    const businessMap = new Map(
      businesses.map((business) => [this.toStringId(business._id), business]),
    );

    const activeBusinessIds = Array.from(businessMap.keys()).map(
      (id) => new Types.ObjectId(id),
    );

    const providerDocs = await this.memberModel
      .find({
        business: { $in: activeBusinessIds },
        status: 'active',
        isBookableProvider: { $ne: false },
      })
      .select('business providerDisplayName serviceIds')
      .lean()
      .exec();

    const providerMap = new Map<
      string,
      Array<{
        id: string;
        name: string;
        serviceIds: string[];
      }>
    >();

    for (const provider of providerDocs) {
      const businessId = this.toStringId(provider.business);
      if (!businessId) {
        continue;
      }
      const row = providerMap.get(businessId) ?? [];
      row.push({
        id: this.toStringId(provider._id),
        name: (provider.providerDisplayName || 'Provider').trim() || 'Provider',
        serviceIds: (provider.serviceIds ?? []).map((id) => this.toStringId(id)),
      });
      providerMap.set(businessId, row);
    }

    const candidates: CentralMarketplaceBusinessCandidate[] = [];

    for (const service of serviceDocs) {
      const businessId = this.toStringId(service.business);
      const business = businessId ? businessMap.get(businessId) : undefined;
      if (!businessId || !business) {
        continue;
      }

      const providersForBusiness = providerMap.get(businessId) ?? [];
      const providersForService = providersForBusiness.filter((provider) => {
        if (provider.serviceIds.length === 0) {
          return true;
        }
        return provider.serviceIds.includes(this.toStringId(service._id));
      });

      const reasons: string[] = [];
      let score = 0;

      if (serviceRegex && serviceRegex.test(service.name)) {
        score += 5;
        reasons.push('strong service match');
      } else if (serviceRegex && service.description && serviceRegex.test(service.description)) {
        score += 3;
        reasons.push('service description match');
      } else if (!serviceRegex) {
        score += 1;
      }

      if (locationRegex) {
        const city = business.address?.city ?? '';
        const state = business.address?.state ?? '';
        const country = business.address?.country ?? '';
        if (locationRegex.test(city)) {
          score += 4;
          reasons.push('city match');
        } else if (locationRegex.test(state) || locationRegex.test(country)) {
          score += 2;
          reasons.push('region match');
        }
      }

      if (targetBusinessRegex) {
        if (targetBusinessRegex.test(business.name)) {
          score += 6;
          reasons.push('direct business match');
        }
      }

      if (
        businessTypeRegex &&
        business.business_type &&
        businessTypeRegex.test(business.business_type)
      ) {
        score += 2;
        reasons.push('business type preference match');
      }

      if (providerRegex) {
        const providerNameMatch = providersForService.some((provider) =>
          providerRegex.test(provider.name),
        );
        if (providerNameMatch) {
          score += criteria.targetProviderName ? 4 : 2;
          reasons.push(
            criteria.targetProviderName
              ? 'direct provider match'
              : 'provider preference match',
          );
        }
      }

      if (criteria.budgetPreference) {
        if (
          criteria.budgetPreference === 'budget' &&
          Number(service.price ?? 0) <= 40
        ) {
          score += 1;
          reasons.push('budget friendly');
        }
        if (
          criteria.budgetPreference === 'premium' &&
          Number(service.price ?? 0) >= 75
        ) {
          score += 1;
          reasons.push('premium tier');
        }
      }

      if (providersForService.length > 0) {
        score += 1;
        reasons.push('bookable providers available');
      }

      candidates.push({
        businessId,
        serviceId: this.toStringId(service._id),
        businessName: business.name,
        businessType: business.business_type ?? null,
        serviceName: service.name,
        servicePrice:
          typeof service.price === 'number' ? service.price : null,
        serviceDurationMins:
          typeof service.durationMins === 'number'
            ? service.durationMins
            : null,
        city: business.address?.city ?? null,
        state: business.address?.state ?? null,
        country: business.address?.country ?? null,
        providerCount: providersForService.length,
        providerIds: providersForService.slice(0, 5).map((provider) => provider.id),
        providerNames: providersForService.slice(0, 3).map((provider) => provider.name),
        score,
        reasons,
      });
    }

    return this.rankMarketplaceCandidates(criteria, candidates).slice(0, limit);
  }

  async searchMarketplaceProviders(
    criteria: CentralMarketplaceSearchCriteria,
    options?: { businessIds?: string[]; limit?: number },
  ): Promise<CentralMarketplaceProviderMatch[]> {
    const providerRegex = this.buildRegex(
      criteria.targetProviderName ?? criteria.providerPreference,
    );
    const businessIds =
      options?.businessIds
        ?.filter(Boolean)
        .filter((id) => Types.ObjectId.isValid(id))
        .map((id) => new Types.ObjectId(id)) ?? [];

    const query: Record<string, unknown> = {
      status: 'active',
      isBookableProvider: { $ne: false },
    };
    if (businessIds.length > 0) {
      query.business = { $in: businessIds };
    }
    if (providerRegex) {
      query.providerDisplayName = providerRegex;
    }

    const rows = await this.memberModel
      .find(query)
      .select('business providerDisplayName serviceIds')
      .limit(options?.limit ?? 10)
      .lean()
      .exec();

    return rows.map((row) => ({
      memberId: this.toStringId(row._id),
      businessId: this.toStringId(row.business),
      providerName: (row.providerDisplayName || 'Provider').trim() || 'Provider',
      serviceIds: (row.serviceIds ?? []).map((id) => this.toStringId(id)),
    }));
  }

  async searchMarketplaceServices(
    criteria: CentralMarketplaceSearchCriteria,
    options?: { businessIds?: string[]; limit?: number },
  ): Promise<CentralMarketplaceServiceMatch[]> {
    const serviceRegex = this.buildRegex(criteria.service);
    const businessIds =
      options?.businessIds
        ?.filter(Boolean)
        .filter((id) => Types.ObjectId.isValid(id))
        .map((id) => new Types.ObjectId(id)) ?? [];

    const query: Record<string, unknown> = {
      isActive: true,
    };
    if (serviceRegex) {
      query.$or = [{ name: serviceRegex }, { description: serviceRegex }];
    }
    if (businessIds.length > 0) {
      query.business = { $in: businessIds };
    }

    const rows = await this.serviceModel
      .find(query)
      .select('business name description')
      .limit(options?.limit ?? 10)
      .lean()
      .exec();

    return rows.map((row) => ({
      serviceId: this.toStringId(row._id),
      businessId: this.toStringId(row.business),
      serviceName: row.name,
      description: row.description ?? null,
    }));
  }

  rankMarketplaceCandidates(
    criteria: CentralMarketplaceSearchCriteria,
    candidates: CentralMarketplaceBusinessCandidate[],
  ): CentralMarketplaceBusinessCandidate[] {
    return [...candidates].sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }

      if (
        criteria.budgetPreference === 'budget' &&
        typeof left.servicePrice === 'number' &&
        typeof right.servicePrice === 'number'
      ) {
        return left.servicePrice - right.servicePrice;
      }

      if (left.providerCount !== right.providerCount) {
        return right.providerCount - left.providerCount;
      }

      if (
        criteria.budgetPreference === 'premium' &&
        typeof left.servicePrice === 'number' &&
        typeof right.servicePrice === 'number'
      ) {
        return right.servicePrice - left.servicePrice;
      }

      return left.businessName.localeCompare(right.businessName);
    });
  }

  getBusinessSummaryForRecommendation(
    candidate: CentralMarketplaceBusinessCandidate,
  ): string {
    const location = [candidate.city, candidate.state]
      .filter(Boolean)
      .join(', ');
    const providerPart =
      candidate.providerNames.length > 0
        ? `Providers: ${candidate.providerNames.join(', ')}`
        : 'Providers available';
    const pricePart =
      typeof candidate.servicePrice === 'number'
        ? `$${candidate.servicePrice.toFixed(0)}`
        : 'price varies';
    const durationPart =
      typeof candidate.serviceDurationMins === 'number'
        ? `${candidate.serviceDurationMins} mins`
        : 'duration varies';

    return `${candidate.businessName}${location ? ` in ${location}` : ''} offers ${candidate.serviceName} (${pricePart}, ${durationPart}). ${providerPart}.`;
  }

  private async findMarketplaceBusiness(params: {
    businessId?: string;
    businessName?: string;
  }): Promise<Record<string, any> | null> {
    const query: Record<string, unknown> = {
      status: { $nin: ['suspended', 'churned'] },
      isActive: { $ne: false },
    };

    if (params.businessId && Types.ObjectId.isValid(params.businessId)) {
      query._id = new Types.ObjectId(params.businessId);
    } else if (params.businessName) {
      query.name = this.buildRegex(params.businessName);
    } else {
      return null;
    }

    return this.businessModel
      .findOne(query)
      .select(
        'name business_type description address website twilioMobileNumber',
      )
      .lean()
      .exec();
  }

  private buildRegex(value?: string): RegExp | null {
    const normalized = value?.trim();
    if (!normalized) {
      return null;
    }

    const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(escaped, 'i');
  }

  private toStringId(value: unknown): string {
    if (!value) {
      return '';
    }
    if (typeof value === 'string') {
      return value;
    }
    if (value instanceof Types.ObjectId) {
      return value.toString();
    }
    if (typeof value === 'object' && 'toString' in (value as object)) {
      return String(value);
    }
    return '';
  }
}
