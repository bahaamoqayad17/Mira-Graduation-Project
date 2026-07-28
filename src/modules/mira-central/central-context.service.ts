import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { MiraCentralPlatformContext } from './agents/shared';
import {
  Business,
  BusinessDocument,
} from '../businesses/schemas/business.schema';
import {
  Service,
  ServiceDocument,
} from '../services/schemas/service.schema';
import { Member, MemberDocument } from '../users/schemas/member.schema';

@Injectable()
export class MiraCentralContextService {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Service.name)
    private readonly serviceModel: Model<ServiceDocument>,
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
  ) {}

  async buildContext(): Promise<MiraCentralPlatformContext> {
    const [
      activeBusinessesCount,
      activeProvidersCount,
      activeServicesCount,
      businessTypes,
      cities,
    ] = await Promise.all([
      this.businessModel.countDocuments({
        status: { $nin: ['suspended', 'churned'] },
        isActive: { $ne: false },
      }),
      this.memberModel.countDocuments({
        status: 'active',
        isBookableProvider: { $ne: false },
      }),
      this.serviceModel.countDocuments({
        isActive: true,
      }),
      this.businessModel.distinct('business_type', {
        status: { $nin: ['suspended', 'churned'] },
        business_type: { $exists: true, $ne: null },
      }),
      this.businessModel.distinct('address.city', {
        status: { $nin: ['suspended', 'churned'] },
        'address.city': { $exists: true, $ne: null },
      }),
    ]);

    return {
      marketplace: {
        activeBusinessesCount,
        activeProvidersCount,
        activeServicesCount,
        sampleBusinessTypes: businessTypes
          .filter((value): value is string => typeof value === 'string' && !!value.trim())
          .slice(0, 10),
        sampleCities: cities
          .filter((value): value is string => typeof value === 'string' && !!value.trim())
          .slice(0, 10),
      },
      currentDateTime: new Date().toISOString(),
    };
  }
}
