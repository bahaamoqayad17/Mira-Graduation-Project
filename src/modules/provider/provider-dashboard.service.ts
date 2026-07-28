import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AvailabilityService } from '../bookings/availability.service';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { Waitlist, WaitlistDocument } from '../bookings/schemas/waitlist.schema';
import { Business, BusinessDocument } from '../businesses/schemas/business.schema';
import { Customer, CustomerDocument } from '../customers/schemas/customer.schema';
import { Service, ServiceDocument } from '../services/schemas/service.schema';
import { MemberDocument } from '../users/schemas/member.schema';
import { ProviderOverviewQueryDto } from './dto/provider-overview-query.dto';
import { ProviderAvailabilityService } from './provider-availability.service';
import {
  addMinutes,
  getBusinessLocalDateString,
  getDayRangeForLocalDate,
  localDateTimeToUtc,
  maxTime,
  minTime,
  timeToMinutes,
} from './provider-timezone.utils';

type TimeBlock = {
  startAt: string;
  endAt: string;
};

@Injectable()
export class ProviderDashboardService {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Waitlist.name)
    private readonly waitlistModel: Model<WaitlistDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Service.name)
    private readonly serviceModel: Model<ServiceDocument>,
    private readonly availabilityService: AvailabilityService,
    private readonly providerAvailabilityService: ProviderAvailabilityService,
  ) {}

  async getOverview(
    businessId: Types.ObjectId,
    member: MemberDocument,
    query: ProviderOverviewQueryDto,
  ): Promise<{
    business: {
      id: string;
      name: string;
      timezone: string;
      currency: string;
    };
    provider: {
      memberId: string;
      displayName: string;
    };
    stats: {
      appointmentsToday: number;
      completedRevenueToday: number;
      projectedRevenueToday: number;
      openSlotsToday: number;
      guestCount: number;
      providerWaitlistCount: number;
      unassignedEligibleWaitlistCount: number;
    };
    todayCalendar: {
      businessHours: {
        open: string | null;
        close: string | null;
        enabled: boolean;
      };
      providerAvailability: {
        startTime: string | null;
        endTime: string | null;
        breaks: Array<{
          label?: string;
          startTime?: string;
          endTime?: string;
        }>;
      };
      bookings: Array<{
        bookingId: string;
        customerName: string;
        serviceName: string;
        status: string;
        startAt: string;
        endAt: string;
        amount: number;
      }>;
      openBlocks: TimeBlock[];
      closedBlocks: TimeBlock[];
    };
  }> {
    const business = await this.businessModel
      .findById(businessId)
      .select('name timezone currency')
      .exec();

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    const localDate =
      query.date || getBusinessLocalDateString(new Date(), business.timezone);
    const { start, end } = getDayRangeForLocalDate(localDate, business.timezone);

    const availabilityPage =
      await this.providerAvailabilityService.getAvailabilityPage(
        businessId,
        member,
      );

    const businessDay = availabilityPage.businessHours.find(
      (day) => day.day === new Date(`${localDate}T00:00:00.000Z`).getUTCDay(),
    );
    const providerDay =
      this.providerAvailabilityService.getProviderDayAvailability(
        availabilityPage.providerAvailability,
        localDate,
      );

    const bookings = await this.bookingModel
      .find({
        business: businessId,
        provider: member._id,
        startAt: { $gte: start, $lt: end },
        status: { $nin: ['cancelled', 'no_show'] },
      })
      .sort({ startAt: 1 })
      .populate('customer', 'name')
      .populate('service', 'name')
      .lean()
      .exec();

    const guestCount = await this.bookingModel.distinct('customer', {
      business: businessId,
      provider: member._id,
      status: { $nin: ['cancelled', 'no_show'] },
    });

    const providerWaitlistCount = await this.waitlistModel.countDocuments({
      business: businessId,
      provider: member._id,
      status: 'waiting',
    });

    const unassignedEligibleWaitlistCount =
      await this.countUnassignedEligibleWaitlist(businessId, member);

    const openBlocks = await this.buildOpenBlocks({
      businessId,
      businessTimezone: business.timezone,
      businessDay,
      providerDay,
      localDate,
      bookings,
      member,
    });

    const closedBlocks = this.buildClosedBlocks(
      business.timezone,
      localDate,
      businessDay,
      providerDay,
      bookings,
    );

    return {
      business: {
        id: business._id.toString(),
        name: business.name,
        timezone: business.timezone,
        currency: business.currency ?? 'USD',
      },
      provider: {
        memberId: member._id.toString(),
        displayName:
          member.providerDisplayName?.trim() || 'Provider',
      },
      stats: {
        appointmentsToday: bookings.filter((booking) =>
          ['confirmed', 'in_progress'].includes(booking.status),
        ).length,
        completedRevenueToday: bookings
          .filter((booking) => booking.status === 'completed')
          .reduce((sum, booking) => sum + Number(booking.amount ?? 0), 0),
        projectedRevenueToday: bookings
          .filter((booking) =>
            ['confirmed', 'in_progress'].includes(booking.status),
          )
          .reduce((sum, booking) => sum + Number(booking.amount ?? 0), 0),
        openSlotsToday: this.countOpenSlots(openBlocks),
        guestCount: guestCount.length,
        providerWaitlistCount,
        unassignedEligibleWaitlistCount,
      },
      todayCalendar: {
        businessHours: {
          open: businessDay?.open ?? null,
          close: businessDay?.close ?? null,
          enabled: businessDay?.enabled !== false,
        },
        providerAvailability: {
          startTime: providerDay?.startTime ?? null,
          endTime: providerDay?.endTime ?? null,
          breaks: providerDay?.breaks ?? [],
        },
        bookings: bookings.map((booking: any) => ({
          bookingId: String(booking._id),
          customerName: booking.customer?.name ?? 'Customer',
          serviceName: booking.service?.name ?? 'Service',
          status: booking.status,
          startAt: new Date(booking.startAt).toISOString(),
          endAt: new Date(booking.endAt).toISOString(),
          amount: Number(booking.amount ?? 0),
        })),
        openBlocks,
        closedBlocks,
      },
    };
  }

  private async countUnassignedEligibleWaitlist(
    businessId: Types.ObjectId,
    member: MemberDocument,
  ): Promise<number> {
    const query: Record<string, unknown> = {
      business: businessId,
      status: 'waiting',
      $or: [{ provider: null }, { provider: { $exists: false } }],
    };

    if ((member.serviceIds ?? []).length > 0) {
      query.service = { $in: member.serviceIds };
    }

    return this.waitlistModel.countDocuments(query).exec();
  }

  private async buildOpenBlocks(params: {
    businessId: Types.ObjectId;
    businessTimezone: string;
    businessDay?: {
      day: number;
      enabled: boolean;
      open: string;
      close: string;
      breaks: Array<{ label?: string; start?: string; end?: string }>;
    };
    providerDay: {
      day: string;
      enabled: boolean;
      startTime: string;
      endTime: string;
      breaks: Array<{
        label?: string;
        startTime?: string;
        endTime?: string;
      }>;
    } | null;
    localDate: string;
    bookings: any[];
    member: MemberDocument;
  }): Promise<TimeBlock[]> {
    const {
      businessId,
      businessTimezone,
      businessDay,
      providerDay,
      localDate,
      bookings,
      member,
    } = params;

    if (!businessDay?.enabled || !providerDay?.enabled) {
      return [];
    }

    const effectiveOpen = maxTime(businessDay.open, providerDay.startTime);
    const effectiveClose = minTime(businessDay.close, providerDay.endTime);
    if (timeToMinutes(effectiveOpen) >= timeToMinutes(effectiveClose)) {
      return [];
    }

    const serviceId = String(
      (member.serviceIds ?? [])[0] ??
        (
          await this.serviceModel
            .findOne({ business: businessId, isActive: true })
            .select('_id')
            .lean()
            .exec()
        )?._id ??
        '',
    );

    if (!serviceId) {
      return [];
    }

    const availability = await this.availabilityService.getAvailableSlots(
      businessId,
      localDate,
      serviceId,
      member._id.toString(),
      businessTimezone,
    );

    const availableSlots = availability.slots
      .filter((slot) => slot.available)
      .map((slot) => slot.startTime)
      .sort((left, right) => left.localeCompare(right));

    if (availableSlots.length === 0) {
      return [];
    }

    const blocks: TimeBlock[] = [];
    let blockStart = availableSlots[0];
    let previous = availableSlots[0];

    for (let index = 1; index < availableSlots.length; index++) {
      const current = availableSlots[index];
      if (timeToMinutes(current) - timeToMinutes(previous) > 15) {
        blocks.push({
          startAt: this.toIso(localDate, blockStart, businessTimezone),
          endAt: this.toIso(
            localDate,
            addMinutes(previous, 15),
            businessTimezone,
          ),
        });
        blockStart = current;
      }
      previous = current;
    }

    blocks.push({
      startAt: this.toIso(localDate, blockStart, businessTimezone),
      endAt: this.toIso(localDate, addMinutes(previous, 15), businessTimezone),
    });

    return blocks;
  }

  private buildClosedBlocks(
    timezone: string,
    localDate: string,
    businessDay:
      | {
          day: number;
          enabled: boolean;
          open: string;
          close: string;
          breaks: Array<{ label?: string; start?: string; end?: string }>;
        }
      | undefined,
    providerDay:
      | {
          day: string;
          enabled: boolean;
          startTime: string;
          endTime: string;
          breaks: Array<{
            label?: string;
            startTime?: string;
            endTime?: string;
          }>;
        }
      | null,
    bookings: any[],
  ): TimeBlock[] {
    if (!businessDay?.enabled) {
      return [];
    }

    const blocks: TimeBlock[] = [];

    if (!providerDay?.enabled) {
      blocks.push({
        startAt: this.toIso(localDate, businessDay.open, timezone),
        endAt: this.toIso(localDate, businessDay.close, timezone),
      });
      return blocks;
    }

    const effectiveOpen = maxTime(businessDay.open, providerDay.startTime);
    const effectiveClose = minTime(businessDay.close, providerDay.endTime);

    if (timeToMinutes(businessDay.open) < timeToMinutes(effectiveOpen)) {
      blocks.push({
        startAt: this.toIso(localDate, businessDay.open, timezone),
        endAt: this.toIso(localDate, effectiveOpen, timezone),
      });
    }

    for (const breakItem of businessDay.breaks ?? []) {
      if (!breakItem.start || !breakItem.end) continue;
      blocks.push({
        startAt: this.toIso(localDate, breakItem.start, timezone),
        endAt: this.toIso(localDate, breakItem.end, timezone),
      });
    }

    for (const breakItem of providerDay.breaks ?? []) {
      if (!breakItem.startTime || !breakItem.endTime) continue;
      blocks.push({
        startAt: this.toIso(localDate, breakItem.startTime, timezone),
        endAt: this.toIso(localDate, breakItem.endTime, timezone),
      });
    }

    for (const booking of bookings) {
      blocks.push({
        startAt: new Date(booking.startAt).toISOString(),
        endAt: new Date(booking.endAt).toISOString(),
      });
    }

    if (timeToMinutes(effectiveClose) < timeToMinutes(businessDay.close)) {
      blocks.push({
        startAt: this.toIso(localDate, effectiveClose, timezone),
        endAt: this.toIso(localDate, businessDay.close, timezone),
      });
    }

    return blocks.sort((left, right) => left.startAt.localeCompare(right.startAt));
  }

  private countOpenSlots(openBlocks: TimeBlock[]): number {
    return openBlocks.reduce((sum, block) => {
      const durationMins =
        (new Date(block.endAt).getTime() - new Date(block.startAt).getTime()) /
        60000;
      return sum + Math.max(0, Math.floor(durationMins / 15));
    }, 0);
  }

  private toIso(localDate: string, time: string, timezone: string): string {
    return localDateTimeToUtc(localDate, time, timezone).toISOString();
  }
}
