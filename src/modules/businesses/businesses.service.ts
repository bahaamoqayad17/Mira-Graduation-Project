import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Business, BusinessDocument } from './schemas/business.schema';
import { AISettings, AISettingsDocument } from './schemas/ai-settings.schema';
import {
  BusinessChannel,
  BusinessChannelDocument,
} from './schemas/business-channel.schema';
import {
  BusinessHours,
  BusinessHoursDocument,
} from './schemas/business-hours.schema';
import { Member, MemberDocument } from '../users/schemas/member.schema';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { UserDocument } from '../users/schemas/user.schema';
import { AuditLogsService } from '../../shared/services/audit-logs.service';
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCES,
  AUDIT_SOURCES,
} from '../../shared/constants/audit.constants';
import { ContextService } from '../ai/context/context.service';
import { StripeService } from '../../integrations/stripe/stripe.service';

@Injectable()
export class BusinessesService {
  private readonly logger = new Logger(BusinessesService.name);

  constructor(
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    @InjectModel(AISettings.name)
    private aiSettingsModel: Model<AISettingsDocument>,
    @InjectModel(BusinessChannel.name)
    private businessChannelModel: Model<BusinessChannelDocument>,
    @InjectModel(BusinessHours.name)
    private businessHoursModel: Model<BusinessHoursDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    private readonly stripeService: StripeService,
    private readonly auditLogsService: AuditLogsService,
    private readonly contextService: ContextService,
  ) {}

  async create(
    createBusinessDto: CreateBusinessDto,
    owner: UserDocument,
  ): Promise<BusinessDocument> {
    const business = new this.businessModel({
      ...createBusinessDto,
      owner: owner._id,
      calendar_provider: 'native', // Default calendar provider
    });

    // Twilio provisioning is intentionally deferred until subscription payment succeeds.

    // Save the business first
    const savedBusiness = await business.save();
    this.auditLogsService.log({
      business: savedBusiness._id,
      user: owner._id,
      actorType: 'user',
      action: AUDIT_ACTIONS.businessCreated,
      resource: AUDIT_RESOURCES.business,
      resourceId: savedBusiness._id,
      after: {
        name: savedBusiness.name,
        email: savedBusiness.email,
        status: savedBusiness.status,
        calendar_provider: savedBusiness.calendar_provider,
      },
      source: AUDIT_SOURCES.api,
    });

    // Automatically add the owner as a member with 'owner' role
    try {
      const member = new this.memberModel({
        user: owner._id,
        business: savedBusiness._id,
        role: 'owner',
        status: 'active',
      });

      await member.save();
      this.logger.log(
        `Owner added as member to business: ${savedBusiness._id.toString()}`,
      );
    } catch (error: unknown) {
      // Log error but don't fail business creation if member creation fails
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(
        `Failed to add owner as member to business: ${errorMessage}`,
        errorStack,
      );
      // Continue even if member creation fails
    }

    // Create default business hours (9am-5pm, Monday-Friday, with lunch break)
    try {
      const defaultBusinessHours = new this.businessHoursModel({
        business: savedBusiness._id,
        weekly: [
          {
            day: 0, // Sunday
            enabled: false,
            open: '09:00',
            close: '17:00',
            breaks: [],
          },
          {
            day: 1, // Monday
            enabled: true,
            open: '09:00',
            close: '17:00',
            breaks: [
              {
                label: 'Lunch',
                start: '12:00',
                end: '13:00',
              },
            ],
          },
          {
            day: 2, // Tuesday
            enabled: true,
            open: '09:00',
            close: '17:00',
            breaks: [
              {
                label: 'Lunch',
                start: '12:00',
                end: '13:00',
              },
            ],
          },
          {
            day: 3, // Wednesday
            enabled: true,
            open: '09:00',
            close: '17:00',
            breaks: [
              {
                label: 'Lunch',
                start: '12:00',
                end: '13:00',
              },
            ],
          },
          {
            day: 4, // Thursday
            enabled: true,
            open: '09:00',
            close: '17:00',
            breaks: [
              {
                label: 'Lunch',
                start: '12:00',
                end: '13:00',
              },
            ],
          },
          {
            day: 5, // Friday
            enabled: true,
            open: '09:00',
            close: '17:00',
            breaks: [
              {
                label: 'Lunch',
                start: '12:00',
                end: '13:00',
              },
            ],
          },
          {
            day: 6, // Saturday
            enabled: false,
            open: '09:00',
            close: '17:00',
            breaks: [],
          },
        ],
      });

      await defaultBusinessHours.save();
      this.logger.log(
        `Default business hours created for business: ${savedBusiness._id.toString()}`,
      );
    } catch (error: unknown) {
      // Log error but don't fail business creation if business hours creation fails
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(
        `Failed to create default business hours for business: ${errorMessage}`,
        errorStack,
      );
      // Continue even if business hours creation fails
    }

    return savedBusiness;
  }

  async findAll(): Promise<BusinessDocument[]> {
    return this.businessModel.find().populate('owner', 'name email').exec();
  }

  async findOne(id: Types.ObjectId): Promise<BusinessDocument> {
    const business = await this.businessModel
      .findById(id)
      .populate('owner', 'name email')
      .exec();
    if (!business) {
      throw new NotFoundException(
        `Business with ID ${id.toString()} not found`,
      );
    }
    return business;
  }

  async update(
    businessId: Types.ObjectId,
    updateBusinessDto: UpdateBusinessDto,
  ): Promise<BusinessDocument> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    const existing = await this.businessModel
      .findById(businessId)
      .lean()
      .exec();

    const business = await this.businessModel
      .findByIdAndUpdate(businessId, updateBusinessDto, { new: true })
      .populate('owner', 'name email')
      .exec();
    if (!business) {
      throw new NotFoundException(
        `Business with ID ${businessId.toString()} not found`,
      );
    }

    this.auditLogsService.log({
      business: businessId,
      actorType: 'system',
      action: AUDIT_ACTIONS.businessUpdated,
      resource: AUDIT_RESOURCES.business,
      resourceId: businessId,
      before: existing
        ? {
            status: existing.status,
            calendar_provider: existing.calendar_provider,
            stripeConnectAccountId: existing.stripeConnectAccountId,
          }
        : undefined,
      after: {
        status: business.status,
        calendar_provider: business.calendar_provider,
        stripeConnectAccountId: business.stripeConnectAccountId,
      },
      source: AUDIT_SOURCES.api,
    });
    this.contextService.clearCache(businessId);

    return business;
  }

  async remove(id: Types.ObjectId): Promise<void> {
    const existing = await this.businessModel.findById(id).lean().exec();
    const result = await this.businessModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(
        `Business with ID ${id.toString()} not found`,
      );
    }

    this.auditLogsService.log({
      business: id,
      actorType: 'system',
      action: AUDIT_ACTIONS.businessDeleted,
      resource: AUDIT_RESOURCES.business,
      resourceId: id,
      before: existing
        ? {
            name: existing.name,
            email: existing.email,
            status: existing.status,
          }
        : undefined,
      source: AUDIT_SOURCES.api,
    });
  }

  /**
   * Create or update AI settings for a business
   */
  async upsertAISettings(
    businessId: Types.ObjectId,
    aiSettingsData: Partial<AISettings>,
  ): Promise<AISettingsDocument> {
    const normalizedData = await this.normalizeAISettingsPayload(
      businessId,
      aiSettingsData,
    );
    const aiSettings = await this.aiSettingsModel.findOneAndUpdate(
      { business: businessId },
      { ...normalizedData, business: businessId },
      { new: true, upsert: true },
    );
    this.contextService.clearCache(businessId);
    return aiSettings;
  }

  /**
   * Get AI settings for a business
   */
  async getAISettings(
    businessId: Types.ObjectId,
  ): Promise<AISettingsDocument | null> {
    return this.aiSettingsModel.findOne({ business: businessId }).exec();
  }

  /**
   * Get AI settings for a business; create with defaults if none exist (one per business).
   */
  async getOrCreateAISettings(
    businessId: Types.ObjectId,
  ): Promise<AISettingsDocument> {
    const existing = await this.aiSettingsModel
      .findOne({ business: businessId })
      .exec();
    if (existing) return existing;
    const created = new this.aiSettingsModel({
      business: businessId,
      tone: 'professional',
      responseLength: 'medium',
      useEmojis: false,
      alwaysGreetByName: false,
      askForPaymentBeforeConfirm: false,
    });
    return created.save();
  }

  /**
   * Update AI settings for a business (partial update).
   */
  async updateAISettings(
    businessId: Types.ObjectId,
    data: Partial<AISettings>,
  ): Promise<AISettingsDocument> {
    const normalizedData = await this.normalizeAISettingsPayload(
      businessId,
      data,
    );
    const updated = await this.aiSettingsModel.findOneAndUpdate(
      { business: businessId },
      { $set: normalizedData },
      { new: true },
    );
    if (!updated) {
      await this.getOrCreateAISettings(businessId);
      return this.updateAISettings(businessId, normalizedData);
    }
    this.contextService.clearCache(businessId);
    return updated;
  }

  private async normalizeAISettingsPayload(
    businessId: Types.ObjectId,
    data: Partial<AISettings>,
  ): Promise<Partial<AISettings>> {
    if (data.askForPaymentBeforeConfirm !== true) {
      return data;
    }

    const stripeReady = await this.isStripeReadyForUpfrontPayment(businessId);
    if (!stripeReady) {
      throw new BadRequestException(
        'Ask for Payment Before Confirmation can only be enabled after Stripe is fully set up for this business',
      );
    }

    return data;
  }

  private async isStripeReadyForUpfrontPayment(
    businessId: Types.ObjectId,
  ): Promise<boolean> {
    const business = await this.businessModel
      .findById(businessId)
      .select('stripeConnectAccountId')
      .lean()
      .exec();

    const accountId = business?.stripeConnectAccountId?.trim();
    if (!accountId) {
      return false;
    }

    try {
      const status =
        await this.stripeService.getConnectAccountStatus(accountId);
      return status.isFullyOnboarded === true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(
        `Failed checking Stripe readiness for business ${businessId.toString()}: ${errorMessage}`,
      );
      return false;
    }
  }

  /**
   * Create a business channel
   */
  async createBusinessChannel(
    businessId: Types.ObjectId,
    channelData: {
      type: string;
      provider: string;
      phoneNumber: string;
      providerSid?: string;
      webhookSecret?: string;
      status?: string;
    },
  ): Promise<BusinessChannelDocument> {
    const channel = new this.businessChannelModel({
      ...channelData,
      business: businessId,
      status: channelData.status || 'active',
    });
    return channel.save();
  }

  /**
   * Get business channels
   */
  async getBusinessChannels(
    businessId: Types.ObjectId,
  ): Promise<BusinessChannelDocument[]> {
    return this.businessChannelModel.find({ business: businessId }).exec();
  }
}
