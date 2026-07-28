import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  BusinessHours,
  BusinessHoursDocument,
} from '../businesses/schemas/business-hours.schema';
import {
  Business,
  BusinessDocument,
} from '../businesses/schemas/business.schema';
import { Booking, BookingDocument } from './schemas/booking.schema';
import { Service, ServiceDocument } from '../services/schemas/service.schema';
import {
  StaffAvailability,
  StaffAvailabilityDocument,
} from '../users/schemas/staff-availability.schema';
import { Member, MemberDocument } from '../users/schemas/member.schema';

export interface TimeSlot {
  startTime: string; // "09:00"
  endTime: string; // "09:45"
  available: boolean;
  providerId?: string;
  providerName?: string;
  groupedSlotId?: string;
  multiProvider?: boolean;
}

interface DaySchedule {
  day: number;
  enabled: boolean;
  open: string;
  close: string;
  breaks?: Array<{
    label?: string;
    start?: string;
    end?: string;
  }>;
}

interface StaffSchedule {
  day: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
  breaks?: Array<{
    label?: string;
    startTime?: string;
    endTime?: string;
  }>;
}

interface ProviderProfile {
  memberId: string;
  name: string;
  serviceIds: string[];
  bookingPriority: number;
}

@Injectable()
export class AvailabilityService {
  constructor(
    @InjectModel(BusinessHours.name)
    private businessHoursModel: Model<BusinessHoursDocument>,
    @InjectModel(Business.name)
    private businessModel: Model<BusinessDocument>,
    @InjectModel(Booking.name)
    private bookingModel: Model<BookingDocument>,
    @InjectModel(Service.name)
    private serviceModel: Model<ServiceDocument>,
    @InjectModel(StaffAvailability.name)
    private staffAvailabilityModel: Model<StaffAvailabilityDocument>,
    @InjectModel(Member.name)
    private memberModel: Model<MemberDocument>,
  ) {}

  /**
   * Get available slots for a date, service(s), and optionally provider
   * Supports both single service (serviceId) and multiple services (serviceIds array)
   */
  async getAvailableSlots(
    businessId: Types.ObjectId,
    date: string,
    serviceIdOrIds: string | string[],
    providerId?: string,
    businessTimezone?: string,
  ): Promise<{
    date: string;
    serviceId?: string;
    serviceIds?: string[];
    totalDuration: number;
    services?: Array<{ id: string; name: string; durationMins: number }>;
    providerId?: string;
    slots: Array<
      TimeSlot & {
        serviceSlots?: Array<{
          serviceId: string;
          serviceName: string;
          providerId?: string;
          providerName?: string;
          startTime: string;
          endTime: string;
          durationMins: number;
        }>;
      }
    >;
    businessHours: {
      open: string;
      close: string;
    };
  }> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    if (!date) {
      throw new BadRequestException('Date is required');
    }

    if (!serviceIdOrIds) {
      throw new BadRequestException('Service ID(s) is required');
    }

    // Normalize to array
    const serviceIdArray = Array.isArray(serviceIdOrIds)
      ? serviceIdOrIds
      : [serviceIdOrIds];
    const resolvedBusinessTimezone =
      businessTimezone || (await this.getBusinessTimezone(businessId));

    if (serviceIdArray.length === 0) {
      throw new BadRequestException('At least one service ID is required');
    }

    // 1. Get all service details
    const services = await Promise.all(
      serviceIdArray.map((id) =>
        this.serviceModel
          .findOne({
            _id: id,
            business: businessId,
            isActive: true,
          })
          .exec(),
      ),
    );

    // Validate all services exist
    const validServices: ServiceDocument[] = [];
    for (let i = 0; i < services.length; i++) {
      const service = services[i];
      if (!service) {
        throw new BadRequestException(
          `Service with ID ${serviceIdArray[i]} not found or inactive`,
        );
      }
      validServices.push(service);
    }

    // Calculate total duration and get buffer times
    const totalDuration = validServices.reduce(
      (sum, service) => sum + service.durationMins,
      0,
    );
    const bufferBefore = validServices[0].bufferBeforeMins;
    const bufferAfter = validServices[validServices.length - 1].bufferAfterMins;
    const serviceSummaries = validServices.map((s) => ({
      id: s._id.toString(),
      name: s.name,
      price: s.price,
      durationMins: s.durationMins,
    }));

    // 2. Get business hours for the date
    const daySchedule = await this.getBusinessHours(businessId, date);
    if (!daySchedule || !daySchedule.enabled) {
      return {
        date,
        serviceId: serviceIdArray.length === 1 ? serviceIdArray[0] : undefined,
        serviceIds: serviceIdArray.length > 1 ? serviceIdArray : undefined,
        totalDuration,
        services: serviceSummaries,
        providerId,
        slots: [],
        businessHours: {
          open: daySchedule?.open || '09:00',
          close: daySchedule?.close || '17:00',
        },
      };
    }

    if (!providerId) {
      const singleProviderCandidates = await this.getEligibleProviderProfiles(
        businessId,
        serviceIdArray,
      );

      const providerSlots = await Promise.all(
        singleProviderCandidates.map(async (provider) => {
          const availability = await this.getAvailableSlots(
            businessId,
            date,
            serviceIdOrIds,
            provider.memberId,
            resolvedBusinessTimezone,
          );

          return availability.slots
            .filter((slot) => slot.available)
            .map((slot) => ({
              ...slot,
              providerId: provider.memberId,
              providerName: provider.name,
              serviceSlots: slot.serviceSlots?.map((serviceSlot) => ({
                ...serviceSlot,
                providerId: provider.memberId,
                providerName: provider.name,
              })),
            }));
        }),
      );

      const mergedSlots = new Map<
        string,
        TimeSlot & {
          serviceSlots?: Array<{
            serviceId: string;
            serviceName: string;
            providerId?: string;
            providerName?: string;
            startTime: string;
            endTime: string;
            durationMins: number;
          }>;
        }
      >();

      for (const slotGroup of providerSlots) {
        for (const slot of slotGroup) {
          const key = `${slot.startTime}-${slot.endTime}-${slot.providerId ?? 'any'}`;
          if (!mergedSlots.has(key)) {
            mergedSlots.set(key, slot);
          }
        }
      }

      if (mergedSlots.size === 0 && serviceIdArray.length > 1) {
        const groupedSlots = await this.buildGroupedMultiProviderSlots({
          businessId,
          date,
          serviceIds: serviceIdArray,
          validServices,
        });
        for (const slot of groupedSlots) {
          mergedSlots.set(slot.groupedSlotId || `${slot.startTime}-${slot.endTime}`, slot);
        }
      }

      return {
        date,
        serviceId: serviceIdArray.length === 1 ? serviceIdArray[0] : undefined,
        serviceIds: serviceIdArray.length > 1 ? serviceIdArray : undefined,
        totalDuration,
        services: serviceSummaries,
        slots: Array.from(mergedSlots.values()).sort((a, b) =>
          a.startTime.localeCompare(b.startTime),
        ),
        businessHours: {
          open: daySchedule.open,
          close: daySchedule.close,
        },
      };
    }

    // 3. Get staff schedule if provider specified
    const staffSchedule = providerId
      ? await this.getStaffSchedule(providerId, date)
      : null;

    // 4. Determine effective working hours
    const effectiveOpen = staffSchedule?.startTime
      ? this.maxTime(daySchedule.open, staffSchedule.startTime)
      : daySchedule.open;
    const effectiveClose = staffSchedule?.endTime
      ? this.minTime(daySchedule.close, staffSchedule.endTime)
      : daySchedule.close;

    if (this.timeToMinutes(effectiveOpen) >= this.timeToMinutes(effectiveClose)) {
      return {
        date,
        serviceId: serviceIdArray.length === 1 ? serviceIdArray[0] : undefined,
        serviceIds: serviceIdArray.length > 1 ? serviceIdArray : undefined,
        totalDuration,
        services: serviceSummaries,
        providerId: providerId || undefined,
        slots: [],
        businessHours: {
          open: daySchedule.open,
          close: daySchedule.close,
        },
      };
    }

    // Normalize breaks format - staff availability uses startTime/endTime, business hours uses start/end
    const businessBreaks = (daySchedule.breaks || []).map((breakItem: any) => ({
      label: breakItem.label,
      start: breakItem.start || breakItem.startTime,
      end: breakItem.end || breakItem.endTime,
    }));
    const staffBreaks = (staffSchedule?.breaks || []).map((breakItem: any) => ({
      label: breakItem.label,
      start: breakItem.start || breakItem.startTime,
      end: breakItem.end || breakItem.endTime,
    }));
    const effectiveBreaks = [...businessBreaks, ...staffBreaks];

    // 5. Get existing bookings
    const bookings = await this.getExistingBookings(
      businessId,
      date,
      providerId,
      resolvedBusinessTimezone,
    );

    // 6. Generate slots with total duration
    const slots = this.generateTimeSlots(
      effectiveOpen,
      effectiveClose,
      effectiveBreaks,
      bookings,
      totalDuration, // Use total duration for multiple services
      bufferBefore,
      bufferAfter,
      resolvedBusinessTimezone,
    );

    // 7. For each slot, calculate individual service timing (if multiple services)
    const slotsWithServiceDetails = slots.map((slot) => {
      if (validServices.length === 1) {
        // Single service - no need for service slots detail
        return slot;
      }

      // Multiple services - calculate timing for each
      let currentServiceStart = slot.startTime;
      const serviceSlots = validServices.map((service: ServiceDocument) => {
        const [hours, mins] = currentServiceStart.split(':').map(Number);
        const serviceEndDate = new Date();
        serviceEndDate.setHours(hours, mins + service.durationMins, 0, 0);
        const serviceEndTime = `${String(serviceEndDate.getHours()).padStart(2, '0')}:${String(serviceEndDate.getMinutes()).padStart(2, '0')}`;

        const serviceSlot = {
          serviceId: service._id.toString(),
          serviceName: service.name,
          price: service.price,
          providerId,
          startTime: currentServiceStart,
          endTime: serviceEndTime,
          durationMins: service.durationMins,
        };

        // Next service starts right after this one ends
        currentServiceStart = serviceEndTime;
        return serviceSlot;
      });

      return {
        ...slot,
        serviceSlots,
      };
    });

    return {
      date,
      serviceId: serviceIdArray.length === 1 ? serviceIdArray[0] : undefined,
      serviceIds: serviceIdArray.length > 1 ? serviceIdArray : undefined,
      totalDuration,
      services: serviceSummaries,
      providerId: providerId || undefined,
      slots: slotsWithServiceDetails.filter((slot) => slot.available),
      businessHours: {
        open: daySchedule.open,
        close: daySchedule.close,
      },
    };
  }

  /**
   * Get available providers for a date and optionally service
   */
  async getAvailableProviders(
    businessId: Types.ObjectId,
    date: string,
    serviceId?: string,
  ): Promise<{
      providers: Array<{
        _id: string;
        memberId?: string;
        name: string;
        email: string;
        available: boolean;
        availableSlots: number;
        serviceIds?: string[];
      }>;
      anyAvailable: boolean;
  }> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    if (!date) {
      throw new BadRequestException('Date is required');
    }

    const serviceFilter = serviceId ? [serviceId] : [];
    const businessTimezone = await this.getBusinessTimezone(businessId);
    const members = await this.memberModel
      .find({
        business: businessId,
        status: 'active',
        role: { $in: ['owner', 'manager', 'staff', 'provider'] },
        isBookableProvider: { $ne: false },
      })
      .populate('user', 'name email')
      .sort({ bookingPriority: 1, createdAt: 1 })
      .exec();

    const providers = await Promise.all(
      members.map(async (member) => {
        const userId = member.user as any;
        if (!userId) return null;
        const providerProfile: ProviderProfile = {
          memberId: member._id.toString(),
          name: member.providerDisplayName || userId.name,
          serviceIds: (member.serviceIds ?? []).map((id) => id.toString()),
          bookingPriority: member.bookingPriority ?? 100,
        };
        if (!this.providerCanPerformServices(providerProfile, serviceFilter)) {
          return null;
        }

        // Get staff availability if exists
        const staffAvailability = await this.staffAvailabilityModel
          .findOne({ provider: member._id })
          .exec();

        // Check if provider has availability for this date
        const dayOfWeek = this.getDayOfWeekFromDate(date);
        const dayNames = [
          'sunday',
          'monday',
          'tuesday',
          'wednesday',
          'thursday',
          'friday',
          'saturday',
        ];
        const dayName = dayNames[dayOfWeek];

        let available = true;
        let availableSlots = 0;

        if (staffAvailability) {
          const daySchedule = staffAvailability.weekly.find(
            (d) => d.day === dayName,
          );
          if (!daySchedule || !daySchedule.enabled) {
            available = false;
          } else {
            // Calculate available slots for this provider
            if (serviceId) {
              const slots = await this.getAvailableSlots(
                businessId,
                date,
                serviceId,
                member._id.toString(),
                businessTimezone,
              );
              availableSlots = slots.slots.length;
            } else {
              // Without service, just check if they have any availability
              availableSlots = 1; // Placeholder
            }
          }
        } else {
          // No staff availability configured, use business hours
          if (serviceId) {
              const slots = await this.getAvailableSlots(
                businessId,
                date,
                serviceId,
                member._id.toString(),
                businessTimezone,
              );
            availableSlots = slots.slots.length;
          } else {
            availableSlots = 1; // Placeholder
          }
        }

        return {
          _id: member._id.toString(),
          memberId: member._id.toString(),
          name: member.providerDisplayName || userId.name,
          email: userId.email,
          available,
          availableSlots,
          serviceIds: providerProfile.serviceIds,
        };
      }),
    );

    const validProviders = providers.filter((p) => p !== null && p.available);

    return {
      providers: validProviders as any,
      anyAvailable: validProviders.length > 0,
    };
  }

  private async getEligibleProviderProfiles(
    businessId: Types.ObjectId,
    serviceIds: string[],
  ): Promise<ProviderProfile[]> {
    const members = await this.memberModel
      .find({
        business: businessId,
        status: 'active',
        role: { $in: ['owner', 'manager', 'staff', 'provider'] },
        isBookableProvider: { $ne: false },
      })
      .populate('user', 'name email')
      .sort({ bookingPriority: 1, createdAt: 1 })
      .exec();

    return members
      .map((member) => {
        const user = member.user as
          | { _id?: Types.ObjectId; name?: string }
          | null;
        const userId = user?._id?.toString();
        const userName = user?.name;
        if (!userId) {
          return null;
        }

        return {
          memberId: member._id.toString(),
          name: member.providerDisplayName || userName || 'Provider',
          serviceIds: (member.serviceIds ?? []).map((serviceId) =>
            serviceId.toString(),
          ),
          bookingPriority: member.bookingPriority ?? 100,
        };
      })
      .filter((provider): provider is ProviderProfile => {
        if (!provider) return false;
        return this.providerCanPerformServices(provider, serviceIds);
      });
  }

  private providerCanPerformServices(
    provider: ProviderProfile,
    serviceIds: string[],
  ): boolean {
    if (provider.serviceIds.length === 0) {
      return true;
    }

    return serviceIds.every((serviceId) => provider.serviceIds.includes(serviceId));
  }

  private providerCanPerformService(
    provider: ProviderProfile,
    serviceId: string,
  ): boolean {
    return (
      provider.serviceIds.length === 0 || provider.serviceIds.includes(serviceId)
    );
  }

  private async buildGroupedMultiProviderSlots(params: {
    businessId: Types.ObjectId;
    date: string;
    serviceIds: string[];
    validServices: ServiceDocument[];
  }): Promise<
    Array<
      TimeSlot & {
        serviceSlots?: Array<{
          serviceId: string;
          serviceName: string;
          providerId?: string;
          providerName?: string;
          startTime: string;
          endTime: string;
          durationMins: number;
        }>;
      }
    >
  > {
    const providers = await this.getEligibleProviderProfiles(
      params.businessId,
      [],
    );
    const candidatesByService = await Promise.all(
      params.validServices.map(async (service) => {
        const serviceId = service._id.toString();
        const candidates = providers.filter((provider) =>
          this.providerCanPerformService(provider, serviceId),
        );

        const rows = await Promise.all(
          candidates.map(async (provider) => {
            const availability = await this.getAvailableSlots(
              params.businessId,
              params.date,
              serviceId,
              provider.memberId,
            );
            return availability.slots
              .filter((slot) => slot.available)
              .map((slot) => ({
                serviceId,
                serviceName: service.name,
                price: service.price,
                durationMins: service.durationMins,
                providerId: provider.memberId,
                providerName: provider.name,
                startTime: slot.startTime,
                endTime: slot.endTime,
              }));
          }),
        );

        return rows.flat().sort((a, b) => a.startTime.localeCompare(b.startTime));
      }),
    );

    if (candidatesByService.some((candidates) => candidates.length === 0)) {
      return [];
    }

    const groupedSlots: Array<
      TimeSlot & {
        serviceSlots: Array<{
          serviceId: string;
          serviceName: string;
          providerId: string;
          providerName: string;
          startTime: string;
          endTime: string;
          durationMins: number;
        }>;
      }
    > = [];
    const maxResults = 50;
    const minGapMins = 15;
    const maxGapMins = 30;

    const walk = (
      serviceIndex: number,
      selected: Array<{
        serviceId: string;
        serviceName: string;
        providerId: string;
        providerName: string;
        startTime: string;
        endTime: string;
        durationMins: number;
      }>,
    ) => {
      if (groupedSlots.length >= maxResults) {
        return;
      }
      if (serviceIndex >= candidatesByService.length) {
        const first = selected[0];
        const last = selected[selected.length - 1];
        const groupedSlotId = selected
          .map(
            (segment) =>
              `${segment.serviceId}:${segment.providerId}:${segment.startTime}-${segment.endTime}`,
          )
          .join('|');
        groupedSlots.push({
          startTime: first.startTime,
          endTime: last.endTime,
          available: true,
          groupedSlotId,
          multiProvider: new Set(selected.map((s) => s.providerId)).size > 1,
          serviceSlots: selected,
        });
        return;
      }

      for (const candidate of candidatesByService[serviceIndex]) {
        const previous = selected[selected.length - 1];
        if (previous) {
          const gap = this.diffMinutes(previous.endTime, candidate.startTime);
          if (gap < minGapMins || gap > maxGapMins) {
            continue;
          }
        }
        walk(serviceIndex + 1, [...selected, candidate]);
      }
    };

    walk(0, []);
    return groupedSlots.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  private async getBusinessHours(
    businessId: Types.ObjectId,
    date: string,
  ): Promise<DaySchedule | null> {
    const dayOfWeek = this.getDayOfWeekFromDate(date);

    const businessHours = await this.businessHoursModel
      .findOne({ business: businessId })
      .exec();

    if (!businessHours) {
      return null;
    }

    const daySchedule = businessHours.weekly.find((d) => d.day === dayOfWeek);
    return daySchedule || null;
  }

  private async getStaffSchedule(
    providerId: string,
    date: string,
  ): Promise<StaffSchedule | null> {
    const dayOfWeek = this.getDayOfWeekFromDate(date);
    const dayNames = [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ];
    const dayName = dayNames[dayOfWeek];

    const staffAvailability = await this.staffAvailabilityModel
      .findOne({ provider: new Types.ObjectId(providerId) })
      .exec();

    if (!staffAvailability) {
      return null;
    }

    const daySchedule = staffAvailability.weekly.find((d) => d.day === dayName);

    if (!daySchedule || !daySchedule.enabled) {
      return null;
    }

    return daySchedule;
  }

  private async getExistingBookings(
    businessId: Types.ObjectId,
    date: string,
    providerId?: string,
    businessTimezone?: string,
  ): Promise<BookingDocument[]> {
    const timezone = businessTimezone || 'UTC';
    const startOfDay = this.localDateTimeToUtc(date, '00:00', timezone);
    const endOfDay = this.localDateTimeToUtc(
      this.addDaysToDateString(date, 1),
      '00:00',
      timezone,
    );

    const query: any = {
      business: businessId,
      startAt: { $gte: startOfDay, $lt: endOfDay },
      status: { $nin: ['cancelled', 'no_show'] },
    };

    if (providerId) {
      query.provider = new Types.ObjectId(providerId);
    }

    return this.bookingModel.find(query).exec();
  }

  private generateTimeSlots(
    openTime: string,
    closeTime: string,
    breaks: Array<{ start?: string; end?: string }>,
    bookings: BookingDocument[],
    serviceDuration: number,
    bufferBefore: number,
    bufferAfter: number,
    businessTimezone?: string,
    slotIntervalMins: number = 15,
  ): TimeSlot[] {
    const slots: TimeSlot[] = [];

    // Parse times
    const [openHour, openMin] = openTime.split(':').map(Number);
    const [closeHour, closeMin] = closeTime.split(':').map(Number);

    let currentHour = openHour;
    let currentMin = openMin;

    while (
      currentHour < closeHour ||
      (currentHour === closeHour && currentMin < closeMin)
    ) {
      const slotStart = `${String(currentHour).padStart(2, '0')}:${String(
        currentMin,
      ).padStart(2, '0')}`;

      // Calculate slot end time
      const slotEndMins = currentMin + serviceDuration;
      const slotEndHour = currentHour + Math.floor(slotEndMins / 60);
      const slotEndMin = slotEndMins % 60;
      const slotEnd = `${String(slotEndHour).padStart(2, '0')}:${String(
        slotEndMin,
      ).padStart(2, '0')}`;

      // Check if slot would exceed closing time
      if (
        slotEndHour > closeHour ||
        (slotEndHour === closeHour && slotEndMin > closeMin)
      ) {
        break;
      }

      // Check if slot conflicts with breaks
      const conflictsWithBreak = breaks.some((breakItem) => {
        if (!breakItem.start || !breakItem.end) return false;
        return this.timeOverlaps(
          slotStart,
          slotEnd,
          breakItem.start,
          breakItem.end,
        );
      });

      // Check if slot conflicts with existing bookings
      const conflictsWithBooking = bookings.some((booking) => {
        const bookingStart = this.dateToTimeString(
          booking.startAt,
          businessTimezone,
        );
        const bookingEnd = this.dateToTimeString(
          booking.endAt,
          businessTimezone,
        );
        // Add buffers to booking times
        const bufferedStart = this.subtractMinutes(bookingStart, bufferBefore);
        const bufferedEnd = this.addMinutes(bookingEnd, bufferAfter);
        return this.timeOverlaps(
          slotStart,
          slotEnd,
          bufferedStart,
          bufferedEnd,
        );
      });

      slots.push({
        startTime: slotStart,
        endTime: slotEnd,
        available: !conflictsWithBreak && !conflictsWithBooking,
      });

      // Move to next slot
      currentMin += slotIntervalMins;
      if (currentMin >= 60) {
        currentHour += Math.floor(currentMin / 60);
        currentMin = currentMin % 60;
      }
    }

    return slots;
  }

  private timeOverlaps(
    start1: string,
    end1: string,
    start2: string,
    end2: string,
  ): boolean {
    const [h1, m1] = start1.split(':').map(Number);
    const [h2, m2] = end1.split(':').map(Number);
    const [h3, m3] = start2.split(':').map(Number);
    const [h4, m4] = end2.split(':').map(Number);

    const time1Start = h1 * 60 + m1;
    const time1End = h2 * 60 + m2;
    const time2Start = h3 * 60 + m3;
    const time2End = h4 * 60 + m4;

    return time1Start < time2End && time1End > time2Start;
  }

  private timeToMinutes(value: string): number {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private diffMinutes(start: string, end: string): number {
    const [startHour, startMin] = start.split(':').map(Number);
    const [endHour, endMin] = end.split(':').map(Number);
    return endHour * 60 + endMin - (startHour * 60 + startMin);
  }

  private dateToTimeString(date: Date, timeZone?: string): string {
    if (timeZone) {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(date);

      const hours = parts.find((part) => part.type === 'hour')?.value ?? '00';
      const minutes =
        parts.find((part) => part.type === 'minute')?.value ?? '00';
      return `${hours}:${minutes}`;
    }

    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  private async getBusinessTimezone(
    businessId: Types.ObjectId,
  ): Promise<string> {
    const business = await this.businessModel
      .findById(businessId)
      .select('timezone')
      .lean()
      .exec();
    return business?.timezone || 'UTC';
  }

  private getDayOfWeekFromDate(date: string): number {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException('Date must be YYYY-MM-DD');
    }

    return new Date(`${date}T00:00:00.000Z`).getUTCDay();
  }

  private maxTime(left: string, right: string): string {
    return this.timeToMinutes(left) >= this.timeToMinutes(right) ? left : right;
  }

  private minTime(left: string, right: string): string {
    return this.timeToMinutes(left) <= this.timeToMinutes(right) ? left : right;
  }

  private localDateTimeToUtc(
    date: string,
    time: string,
    timeZone: string,
  ): Date {
    const [year, month, day] = date.split('-').map(Number);
    const [hour, minute] = time.split(':').map(Number);
    const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
    const offsetMs = this.getTimezoneOffsetMs(new Date(utcGuess), timeZone);
    return new Date(utcGuess - offsetMs);
  }

  private getTimezoneOffsetMs(date: Date, timeZone: string): number {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const lookup = (type: string, fallback: string) =>
      Number(parts.find((part) => part.type === type)?.value ?? fallback);

    const zonedYear = lookup('year', '1970');
    const zonedMonth = lookup('month', '1');
    const zonedDay = lookup('day', '1');
    const zonedHour = lookup('hour', '0');
    const zonedMinute = lookup('minute', '0');
    const zonedSecond = lookup('second', '0');

    const reconstructedUtc = Date.UTC(
      zonedYear,
      zonedMonth - 1,
      zonedDay,
      zonedHour,
      zonedMinute,
      zonedSecond,
      0,
    );

    return reconstructedUtc - date.getTime();
  }

  private addDaysToDateString(date: string, days: number): string {
    const seed = new Date(`${date}T00:00:00.000Z`);
    seed.setUTCDate(seed.getUTCDate() + days);
    const year = seed.getUTCFullYear();
    const month = String(seed.getUTCMonth() + 1).padStart(2, '0');
    const day = String(seed.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private addMinutes(time: string, minutes: number): string {
    const [hours, mins] = time.split(':').map(Number);
    const totalMins = hours * 60 + mins + minutes;
    const newHours = Math.floor(totalMins / 60);
    const newMins = totalMins % 60;
    return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(
      2,
      '0',
    )}`;
  }

  private subtractMinutes(time: string, minutes: number): string {
    return this.addMinutes(time, -minutes);
  }
}
