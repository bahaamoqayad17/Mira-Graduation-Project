import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  BusinessHours,
  BusinessHoursDocument,
} from './schemas/business-hours.schema';
import { UpdateBusinessHoursDto } from './dto/update-business-hours.dto';
import type { ObjectId } from 'mongoose';
import { ContextService } from '../ai/context/context.service';

@Injectable()
export class BusinessHoursService {
  constructor(
    @InjectModel(BusinessHours.name)
    private businessHoursModel: Model<BusinessHoursDocument>,
    private readonly contextService: ContextService,
  ) {}

  private getDefaultBusinessHours(businessId: Types.ObjectId) {
    return {
      business: businessId,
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
    };
  }

  async findOne(businessId: Types.ObjectId): Promise<BusinessHoursDocument> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    let businessHours = await this.businessHoursModel
      .findOne({ business: businessId })
      .populate('business', 'name')
      .exec();

    // If not found, create default business hours
    if (!businessHours) {
      const defaultHours = this.getDefaultBusinessHours(businessId);
      businessHours = new this.businessHoursModel(defaultHours);
      await businessHours.save();
      await businessHours.populate('business', 'name');
    }

    return businessHours;
  }

  async update(
    businessId: Types.ObjectId,
    updateBusinessHoursDto: UpdateBusinessHoursDto,
  ): Promise<BusinessHoursDocument> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    const businessHours = await this.businessHoursModel
      .findOneAndUpdate(
        { business: businessId },
        {
          business: businessId,
          weekly: updateBusinessHoursDto.weekly,
        },
        { new: true, upsert: true },
      )
      .populate('business', 'name')
      .exec();

    this.contextService.clearCache(businessId);
    return businessHours;
  }
}
