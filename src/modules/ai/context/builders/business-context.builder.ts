import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Business,
  BusinessDocument,
} from '../../../businesses/schemas/business.schema';
import {
  AISettings,
  AISettingsDocument,
} from '../../../businesses/schemas/ai-settings.schema';
import {
  BusinessHours,
  BusinessHoursDocument,
} from '../../../businesses/schemas/business-hours.schema';

export interface BusinessContextData {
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
}

@Injectable()
export class BusinessContextBuilder {
  constructor(
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    @InjectModel(AISettings.name)
    private aiSettingsModel: Model<AISettingsDocument>,
    @InjectModel(BusinessHours.name)
    private businessHoursModel: Model<BusinessHoursDocument>,
  ) {}

  async build(businessId: Types.ObjectId): Promise<BusinessContextData> {
    const [business, aiSettings, businessHours] = await Promise.all([
      this.businessModel.findById(businessId).lean().exec(),
      this.aiSettingsModel.findOne({ business: businessId }).lean().exec(),
      this.businessHoursModel.findOne({ business: businessId }).lean().exec(),
    ]);

    if (!business) {
      throw new Error(`Business with ID ${businessId.toString()} not found`);
    }

    return {
      business: {
        name: business.name,
        business_type: business.business_type,
        description: business.description,
        timezone: business.timezone,
        currency: business.currency,
        email: business.email,
        mobile_number: business.mobile_number,
        calendarProvider:
          business.calendar_provider === 'square' ? 'square' : 'native',
        integrations: {
          square: {
            connected:
              business.calendar_provider === 'square' &&
              !!business.square?.access_token &&
              !!business.square?.location_id,
            locationId: business.square?.location_id,
            merchantId: business.square?.merchant_id,
            environment: business.square?.environment,
          },
        },
        address: business.address,
      },
      aiSettings: {
        greetingMessage: aiSettings?.greetingMessage,
        fallbackMessage: aiSettings?.fallbackMessage,
        tone: aiSettings?.tone || 'professional',
        responseLength: aiSettings?.responseLength || 'medium',
        useEmojis: aiSettings?.useEmojis ?? false,
        alwaysGreetByName: aiSettings?.alwaysGreetByName ?? false,
        askForPaymentBeforeConfirm:
          aiSettings?.askForPaymentBeforeConfirm ?? false,
        customPrompt: aiSettings?.customPrompt,
      },
      businessHours: {
        weekly: businessHours?.weekly || [],
      },
    };
  }
}
