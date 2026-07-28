import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BusinessHours, BusinessHoursDocument } from '../businesses/schemas/business-hours.schema';
import { StaffAvailability, StaffAvailabilityDocument } from '../users/schemas/staff-availability.schema';
import { MemberDocument } from '../users/schemas/member.schema';
import { UpdateAvailabilityDto } from '../businesses/dto/update-availability.dto';
import { maxTime, minTime, timeToMinutes } from './provider-timezone.utils';

type ProviderDayAvailability = {
  day: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
  breaks: Array<{
    label?: string;
    startTime?: string;
    endTime?: string;
  }>;
};

type BusinessDayHours = {
  day: number;
  enabled: boolean;
  open: string;
  close: string;
  breaks: Array<{
    label?: string;
    start?: string;
    end?: string;
  }>;
};

@Injectable()
export class ProviderAvailabilityService {
  constructor(
    @InjectModel(BusinessHours.name)
    private readonly businessHoursModel: Model<BusinessHoursDocument>,
    @InjectModel(StaffAvailability.name)
    private readonly staffAvailabilityModel: Model<StaffAvailabilityDocument>,
  ) {}

  async getAvailabilityPage(
    businessId: Types.ObjectId,
    member: MemberDocument,
  ): Promise<{
    businessHours: BusinessDayHours[];
    providerAvailability: ProviderDayAvailability[];
  }> {
    const businessHours = await this.getBusinessHoursOrThrow(businessId);
    const providerAvailability = await this.ensureAvailabilityDocument(
      businessId,
      member,
    );

    return {
      businessHours: this.normalizeBusinessHours(businessHours.weekly ?? []),
      providerAvailability: this.normalizeProviderAvailability(
        providerAvailability.weekly ?? [],
      ),
    };
  }

  async ensureAvailabilityDocument(
    businessId: Types.ObjectId,
    member: MemberDocument,
  ): Promise<StaffAvailabilityDocument> {
    const existing = await this.staffAvailabilityModel
      .findOne({ provider: member._id })
      .exec();

    if (existing) {
      return existing;
    }

    const businessHours = await this.getBusinessHoursOrThrow(businessId);
    return this.staffAvailabilityModel.create({
      provider: member._id,
      weekly: this.mapBusinessHoursToProviderAvailability(
        businessHours.weekly ?? [],
      ),
    });
  }

  async updateAvailability(
    businessId: Types.ObjectId,
    member: MemberDocument,
    dto: UpdateAvailabilityDto,
  ): Promise<{
    businessHours: BusinessDayHours[];
    providerAvailability: ProviderDayAvailability[];
  }> {
    const businessHours = await this.getBusinessHoursOrThrow(businessId);
    const normalizedBusinessHours = this.normalizeBusinessHours(
      businessHours.weekly ?? [],
    );
    const normalizedProviderWeekly = this.normalizeProviderAvailability(
      dto.weekly ?? [],
    );

    this.validateAvailabilityWithinBusinessHours(
      normalizedBusinessHours,
      normalizedProviderWeekly,
    );

    await this.staffAvailabilityModel
      .findOneAndUpdate(
        { provider: member._id },
        { provider: member._id, weekly: normalizedProviderWeekly },
        { new: true, upsert: true },
      )
      .exec();

    return {
      businessHours: normalizedBusinessHours,
      providerAvailability: normalizedProviderWeekly,
    };
  }

  getProviderDayAvailability(
    weekly: ProviderDayAvailability[],
    localDate: string,
  ): ProviderDayAvailability | null {
    const dayName = this.dayNumberToName(this.getUtcDayFromLocalDate(localDate));
    return weekly.find((day) => day.day === dayName) ?? null;
  }

  private async getBusinessHoursOrThrow(
    businessId: Types.ObjectId,
  ): Promise<BusinessHoursDocument> {
    const businessHours = await this.businessHoursModel
      .findOne({ business: businessId })
      .exec();

    if (!businessHours) {
      throw new NotFoundException('Business hours not configured for business');
    }

    return businessHours;
  }

  private normalizeBusinessHours(
    weekly: Array<{
      day: number;
      enabled: boolean;
      open: string;
      close: string;
      breaks?: Array<{ label?: string; start?: string; end?: string }>;
    }>,
  ): BusinessDayHours[] {
    return weekly.map((day) => ({
      day: day.day,
      enabled: day.enabled !== false,
      open: day.open,
      close: day.close,
      breaks: (day.breaks ?? []).map((breakItem) => ({
        label: breakItem.label,
        start: breakItem.start,
        end: breakItem.end,
      })),
    }));
  }

  private normalizeProviderAvailability(
    weekly: Array<{
      day: string;
      enabled?: boolean;
      startTime: string;
      endTime: string;
      breaks?: Array<{
        label?: string;
        startTime?: string;
        endTime?: string;
      }>;
    }>,
  ): ProviderDayAvailability[] {
    return weekly.map((day) => ({
      day: day.day,
      enabled: day.enabled !== false,
      startTime: day.startTime,
      endTime: day.endTime,
      breaks: (day.breaks ?? []).map((breakItem) => ({
        label: breakItem.label,
        startTime: breakItem.startTime,
        endTime: breakItem.endTime,
      })),
    }));
  }

  private mapBusinessHoursToProviderAvailability(
    weekly: Array<{
      day: number;
      enabled: boolean;
      open: string;
      close: string;
      breaks?: Array<{ label?: string; start?: string; end?: string }>;
    }>,
  ): ProviderDayAvailability[] {
    return this.normalizeBusinessHours(weekly).map((day) => ({
      day: this.dayNumberToName(day.day),
      enabled: day.enabled,
      startTime: day.open,
      endTime: day.close,
      breaks: day.breaks.map((breakItem) => ({
        label: breakItem.label,
        startTime: breakItem.start,
        endTime: breakItem.end,
      })),
    }));
  }

  private validateAvailabilityWithinBusinessHours(
    businessHours: BusinessDayHours[],
    providerWeekly: ProviderDayAvailability[],
  ): void {
    const businessMap = new Map(
      businessHours.map((day) => [this.dayNumberToName(day.day), day]),
    );

    for (const day of providerWeekly) {
      const businessDay = businessMap.get(day.day);
      if (!businessDay) {
        throw new BadRequestException(
          `Unknown business day mapping for ${day.day}`,
        );
      }

      if (!businessDay.enabled && day.enabled) {
        throw new BadRequestException(
          `${day.day} cannot be enabled because the business is closed that day`,
        );
      }

      if (!day.enabled) {
        continue;
      }

      if (timeToMinutes(day.startTime) >= timeToMinutes(day.endTime)) {
        throw new BadRequestException(
          `${day.day} provider availability start must be before end`,
        );
      }

      if (timeToMinutes(day.startTime) < timeToMinutes(businessDay.open)) {
        throw new BadRequestException(
          `${day.day} provider start time cannot be earlier than business opening`,
        );
      }

      if (timeToMinutes(day.endTime) > timeToMinutes(businessDay.close)) {
        throw new BadRequestException(
          `${day.day} provider end time cannot be later than business closing`,
        );
      }

      for (const breakItem of day.breaks) {
        if (!breakItem.startTime || !breakItem.endTime) {
          continue;
        }

        if (
          timeToMinutes(breakItem.startTime) >=
          timeToMinutes(breakItem.endTime)
        ) {
          throw new BadRequestException(
            `${day.day} break start must be before break end`,
          );
        }

        if (
          timeToMinutes(breakItem.startTime) < timeToMinutes(day.startTime) ||
          timeToMinutes(breakItem.endTime) > timeToMinutes(day.endTime)
        ) {
          throw new BadRequestException(
            `${day.day} break must stay within provider availability`,
          );
        }
      }

      const boundedStart = maxTime(day.startTime, businessDay.open);
      const boundedEnd = minTime(day.endTime, businessDay.close);
      if (
        boundedStart !== day.startTime ||
        boundedEnd !== day.endTime
      ) {
        throw new BadRequestException(
          `${day.day} provider hours must stay within business hours`,
        );
      }
    }
  }

  private dayNumberToName(day: number): string {
    return (
      [
        'sunday',
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday',
      ][day] ?? 'monday'
    );
  }

  private getUtcDayFromLocalDate(localDate: string): number {
    return new Date(`${localDate}T00:00:00.000Z`).getUTCDay();
  }
}

