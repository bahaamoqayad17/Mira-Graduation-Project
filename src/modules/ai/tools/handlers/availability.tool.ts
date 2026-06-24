import { Injectable, Logger } from '@nestjs/common';
import { Types } from 'mongoose';
import { AvailabilityService } from '../../../bookings/availability.service';
import { BusinessesService } from '../../../businesses/businesses.service';
import { ServicesService } from '../../../services/services.service';
import { SquareApiClient } from '../../../../integrations/square/square-api.client';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from '../interfaces/tool.interface';
import { ToolContext } from '../interfaces/tool-context.interface';

type AvailabilityTimeSlot = {
  startTime: string | null;
  endTime: string | null;
  available: boolean;
  raw?: unknown;
  location_id?: string;
  serviceSlots?: Array<{
    serviceVariationId?: string;
    serviceId?: string;
    serviceName?: string;
    teamMemberId?: string;
    durationMins?: number;
    startAt?: string;
    endAt?: string;
  }>;
};

@Injectable()
export class AvailabilityTool implements IToolHandler {
  private readonly logger = new Logger(AvailabilityTool.name);

  name = 'get_availability';
  definition: ToolDefinition = {
    type: 'function',
    function: {
      name: 'get_availability',
      description:
        'Get open slots for a date or date range and service. serviceId or serviceIds.',
      parameters: {
        type: 'object',
        properties: {
          date: {
            type: 'string',
            description: 'Single-day request, format YYYY-MM-DD.',
            pattern: '^\\d{4}-\\d{2}-\\d{2}$',
          },
          startDate: {
            type: 'string',
            description:
              'Range request start date, format YYYY-MM-DD. Must be used with endDate.',
            pattern: '^\\d{4}-\\d{2}-\\d{2}$',
          },
          endDate: {
            type: 'string',
            description:
              'Range request end date, format YYYY-MM-DD (inclusive).',
            pattern: '^\\d{4}-\\d{2}-\\d{2}$',
          },
          serviceId: {
            type: 'string',
            description: 'One service. OR serviceIds.',
          },
          serviceIds: {
            type: 'array',
            items: { type: 'string' },
            description: 'Max 5 for consecutive. OR serviceId.',
            maxItems: 5,
          },
          providerId: {
            type: 'string',
            description:
              'Provider userId when a specific staff provider is selected. Omit only for any-provider or grouped multi-provider openings.',
          },
        },
        required: [],
      },
    },
  };

  constructor(
    private availabilityService: AvailabilityService,
    private businessesService: BusinessesService,
    private servicesService: ServicesService,
    private squareApiClient: SquareApiClient,
  ) {}

  async execute(args: any, context: ToolContext): Promise<ToolResult> {
    try {
      const businessId = context.businessId;
      const serviceIdOrIds = args.serviceIds || args.serviceId;
      if (!serviceIdOrIds) {
        return {
          success: false,
          error: 'Either serviceId or serviceIds is required',
        };
      }

      const normalizedServiceIds = Array.isArray(serviceIdOrIds)
        ? serviceIdOrIds
        : [serviceIdOrIds];
      const invalidServiceId = normalizedServiceIds.find(
        (value) => typeof value !== 'string' || !Types.ObjectId.isValid(value),
      );
      if (invalidServiceId) {
        return {
          success: false,
          error: 'A valid serviceId is required for availability lookup',
        };
      }

      const rangeInput = this.normalizeRangeInput(
        this.extractText(args.startDate),
        this.extractText(args.endDate),
      );
      if (rangeInput.error) {
        return { success: false, error: rangeInput.error };
      }
      const requestedDate = this.extractText(args.date);
      const hasExplicitRange = !!rangeInput.startDate && !!rangeInput.endDate;
      const requestedProviderId = this.extractProviderId(args.providerId);

      // Get business to check calendar provider
      const business = await this.businessesService.findOne(businessId);
      const implicitWeekRange =
        !hasExplicitRange && !requestedDate
          ? this.buildDefaultWeekRange(this.extractText(business?.timezone))
          : undefined;
      const effectiveRange = hasExplicitRange
        ? {
            startDate: rangeInput.startDate!,
            endDate: rangeInput.endDate!,
          }
        : implicitWeekRange;
      const isRange = !!effectiveRange;

      if (isRange) {
        if (business.calendar_provider === 'square') {
          return this.getSquareAvailabilityRange(
            business,
            effectiveRange!.startDate,
            effectiveRange!.endDate,
            serviceIdOrIds,
            requestedProviderId,
          );
        }
        return this.getNativeAvailabilityRange(
          businessId,
          effectiveRange!.startDate,
          effectiveRange!.endDate,
          serviceIdOrIds,
          requestedProviderId,
        );
      }

      const date = requestedDate!;

      // Use Square API for Square-enabled businesses
      if (business.calendar_provider === 'square') {
        return this.getSquareAvailability(
          business,
          date,
          serviceIdOrIds,
          requestedProviderId,
        );
      }

      // Native availability service
      const availability = await this.availabilityService.getAvailableSlots(
        businessId,
        date,
        serviceIdOrIds,
        requestedProviderId,
      );

      return {
        success: true,
        data: availability,
      };
    } catch (error) {
      this.logger.error('Failed to get availability', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to get availability',
      };
    }
  }

  private async getNativeAvailabilityRange(
    businessId: Types.ObjectId,
    startDate: string,
    endDate: string,
    serviceIdOrIds: string | string[],
    providerId?: string,
  ): Promise<ToolResult> {
    const dates = this.getDateRange(startDate, endDate);
    const rows = await Promise.all(
      dates.map(async (date) => {
        return this.availabilityService.getAvailableSlots(
          businessId,
          date,
          serviceIdOrIds,
          providerId,
        );
      }),
    );

    return {
      success: true,
      data: {
        startDate,
        endDate,
        source: 'native',
        days: rows.map((row) => ({
          date: row.date,
          slots: (row.slots ?? []).filter((slot) => slot.available !== false),
          businessHours: row.businessHours,
          serviceId: row.serviceId,
          serviceIds: row.serviceIds,
          totalDuration: row.totalDuration,
          services: row.services,
          providerId: row.providerId,
        })),
      },
    };
  }

  /**
   * Get single-day availability from Square Bookings API.
   */
  private async getSquareAvailability(
    business: any,
    date: string,
    serviceIdOrIds: string | string[],
    providerId?: string,
  ): Promise<ToolResult> {
    const rangeResult = await this.getSquareAvailabilityRange(
      business,
      date,
      date,
      serviceIdOrIds,
      providerId,
    );
    if (!rangeResult.success) return rangeResult;

    const data = rangeResult.data as
      | {
          days?: Array<{ date: string; slots?: AvailabilityTimeSlot[] }>;
          source?: string;
        }
      | undefined;
    const day = data?.days?.find((row) => row.date === date);

    return {
      success: true,
      data: {
        date,
        slots: day?.slots ?? [],
        source: data?.source ?? 'square',
      },
    };
  }

  /**
   * Get range availability from Square Bookings API using one search call.
   */
  private async getSquareAvailabilityRange(
    business: any,
    startDate: string,
    endDate: string,
    serviceIdOrIds: string | string[],
    providerId?: string,
  ): Promise<ToolResult> {
    const context = this.squareApiClient.buildContextFromBusiness(business);
    if (!context) {
      this.logger.warn(
        `Business ${business._id} missing Square credentials, falling back to native`,
      );
      return {
        success: false,
        error:
          'Square integration not configured. Please connect Square in settings.',
      };
    }

    const serviceIds = Array.isArray(serviceIdOrIds)
      ? serviceIdOrIds
      : [serviceIdOrIds];
    const effectiveProviderId =
      providerId ?? (await this.resolveDefaultSquareProviderId(business));
    const segmentPayload = await this.buildSquareSegmentFilters(
      business,
      serviceIds,
      effectiveProviderId,
    );
    if (!segmentPayload) {
      return {
        success: false,
        error:
          'No services are synced with Square. Please sync services first.',
      };
    }

    const startRange = this.ymdToLocalDate(startDate, 0, 0, 0);
    const endRange = this.ymdToLocalDate(endDate, 23, 59, 59);
    const response = await this.squareApiClient.searchAvailability(context, {
      start_at_range: {
        start_at: startRange.toISOString(),
        end_at: endRange.toISOString(),
      },
      location_id: context.locationId,
      segment_filters: segmentPayload.segmentFilters,
    });

    if (response.errors) {
      this.logger.error('Square availability search failed', response.errors);
      const err = response.errors[0];
      let errorMsg = err.detail || 'Failed to get Square availability';

      if (
        err.code === 'INVALID_VALUE' &&
        err.detail?.includes('not bookable')
      ) {
        errorMsg =
          'We cannot book this specific service right now. It might be fully booked or unavailable.';
      }

      if (
        err.field?.includes('team_member_id_filter') ||
        err.detail?.includes('team member who performs the selected service')
      ) {
        errorMsg =
          "I'm sorry, but we don't have a team member available for that specific service right now. Could I suggest checking another service?";
      }

      return {
        success: false,
        error: errorMsg,
      };
    }

    const requestedDates = this.getDateRange(startDate, endDate);
    const byDate = new Map<string, AvailabilityTimeSlot[]>();
    for (const date of requestedDates) byDate.set(date, []);

    const mappedSlots = this.mapSquareSlots(
      response.data?.availabilities ?? [],
      segmentPayload.variationToService,
    );
    for (const row of mappedSlots) {
      if (!byDate.has(row.date)) continue;
      byDate.get(row.date)!.push(row.slot);
    }

    return {
      success: true,
      data: {
        startDate,
        endDate,
        source: 'square',
        days: requestedDates.map((date) => ({
          date,
          slots: byDate.get(date) ?? [],
          providerId: effectiveProviderId,
        })),
      },
    };
  }

  private async buildSquareSegmentFilters(
    business: any,
    serviceIds: string[],
    providerId?: string,
  ): Promise<
    | {
        segmentFilters: Array<{
          service_variation_id: string;
          team_member_id_filter?: { any?: string[] };
        }>;
        variationToService: Record<string, { id: string; name: string }>;
      }
    | undefined
  > {
    const segmentFilters: Array<{
      service_variation_id: string;
      team_member_id_filter?: { any?: string[] };
    }> = [];
    const variationToService: Record<string, { id: string; name: string }> = {};

    for (const serviceId of serviceIds) {
      const service = await this.servicesService.findOne(
        serviceId,
        business._id,
      );
      if (!service?.squareServiceId) {
        this.logger.warn(`Service ${serviceId} not synced with Square`);
        continue;
      }

      const filter: {
        service_variation_id: string;
        team_member_id_filter?: { any: string[] };
      } = {
        service_variation_id: service.squareServiceId,
      };
      if (providerId && providerId !== 'any') {
        filter.team_member_id_filter = { any: [providerId] };
      }

      segmentFilters.push(filter);
      variationToService[service.squareServiceId] = {
        id: service._id?.toString?.() ?? serviceId,
        name: service.name,
      };
    }

    if (!segmentFilters.length) return undefined;
    return { segmentFilters, variationToService };
  }

  private mapSquareSlots(
    availabilities: Array<Record<string, any>>,
    variationToService: Record<string, { id: string; name: string }>,
  ): Array<{ date: string; slot: AvailabilityTimeSlot }> {
    const out: Array<{ date: string; slot: AvailabilityTimeSlot }> = [];
    for (const slot of availabilities) {
      const startAtIso = slot.start_at || slot.startAt;
      const startDate = startAtIso ? new Date(startAtIso) : null;
      if (!startDate || Number.isNaN(startDate.getTime())) continue;

      const segments = Array.isArray(slot.appointment_segments)
        ? slot.appointment_segments
        : [];
      let runningDate = new Date(startDate);
      let totalDuration = 0;
      const serviceSlots: AvailabilityTimeSlot['serviceSlots'] = [];

      for (const seg of segments) {
        const duration = Number(seg.duration_minutes || 0);
        totalDuration += duration;

        const segStart = new Date(runningDate);
        const segEnd = new Date(runningDate);
        segEnd.setMinutes(segEnd.getMinutes() + duration);

        const variationId = seg.service_variation_id;
        const mapped = variationId
          ? variationToService[variationId]
          : undefined;

        serviceSlots.push({
          serviceVariationId: variationId,
          serviceId: mapped?.id,
          serviceName: mapped?.name,
          teamMemberId: seg.team_member_id,
          durationMins: duration,
          startAt: segStart.toISOString(),
          endAt: segEnd.toISOString(),
        });

        runningDate = segEnd;
      }

      const endDate = new Date(startDate);
      endDate.setMinutes(endDate.getMinutes() + totalDuration);
      const dateKey = this.dateToYmd(startDate);

      out.push({
        date: dateKey,
        slot: {
          startTime: this.hhmm(startDate),
          endTime: this.hhmm(endDate),
          available: true,
          raw: slot,
          location_id: slot.location_id,
          serviceSlots: serviceSlots.length ? serviceSlots : undefined,
        },
      });
    }
    return out;
  }

  private normalizeRangeInput(
    startDate?: string,
    endDate?: string,
  ): { startDate?: string; endDate?: string; error?: string } {
    if (!startDate && !endDate) return {};
    if (!startDate || !endDate) {
      return {
        error: 'Both startDate and endDate are required for range availability',
      };
    }
    if (!this.isYmd(startDate) || !this.isYmd(endDate)) {
      return {
        error: 'startDate and endDate must be valid YYYY-MM-DD dates',
      };
    }

    const start = this.ymdToLocalDate(startDate, 0, 0, 0);
    const end = this.ymdToLocalDate(endDate, 0, 0, 0);
    if (end.getTime() < start.getTime()) {
      return { error: 'endDate must be on or after startDate' };
    }

    return { startDate, endDate };
  }

  private getDateRange(startDate: string, endDate: string): string[] {
    const start = this.ymdToLocalDate(startDate, 0, 0, 0);
    const end = this.ymdToLocalDate(endDate, 0, 0, 0);
    const out: string[] = [];

    for (
      let cursor = new Date(start);
      cursor.getTime() <= end.getTime();
      cursor.setDate(cursor.getDate() + 1)
    ) {
      out.push(this.dateToYmd(cursor));
    }

    return out;
  }

  private ymdToLocalDate(
    ymd: string,
    hour: number,
    minute: number,
    second: number,
  ): Date {
    const [year, month, day] = ymd.split('-').map(Number);
    return new Date(year, month - 1, day, hour, minute, second, 0);
  }

  private dateToYmd(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  private hhmm(date: Date): string {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  private isYmd(value: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(value);
  }

  private extractText(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed || undefined;
  }

  private extractProviderId(value: unknown): string | undefined {
    const providerId = this.extractText(value);
    if (!providerId || providerId.toLowerCase() === 'any') {
      return undefined;
    }
    return providerId;
  }

  private async resolveDefaultSquareProviderId(
    business: any,
  ): Promise<string | undefined> {
    const context = this.squareApiClient.buildContextFromBusiness(business);
    if (!context) {
      return undefined;
    }

    try {
      const teamMembersResponse =
        await this.squareApiClient.searchTeamMembers(context);
      const profiles =
        teamMembersResponse.data?.team_member_booking_profiles ?? [];
      const bookableProfile = profiles.find((profile) => profile.is_bookable);
      return bookableProfile?.team_member_id;
    } catch (error) {
      this.logger.log('Failed resolving default Square provider', error);
      return undefined;
    }
  }

  private getTodayDateString(): string {
    const now = new Date();
    return this.dateToYmd(now);
  }

  private buildDefaultWeekRange(timezone?: string): {
    startDate: string;
    endDate: string;
  } {
    const today = this.getTodayDateStringInTimezone(timezone);
    const start = this.ymdToLocalDate(today, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);

    return {
      startDate: this.dateToYmd(start),
      endDate: this.dateToYmd(end),
    };
  }

  private getTodayDateStringInTimezone(timezone?: string): string {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone || 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());

      const year = parts.find((part) => part.type === 'year')?.value;
      const month = parts.find((part) => part.type === 'month')?.value;
      const day = parts.find((part) => part.type === 'day')?.value;

      if (year && month && day) {
        return `${year}-${month}-${day}`;
      }
    } catch (error) {
      this.logger.log('Failed resolving today in business timezone', error);
    }

    return this.getTodayDateString();
  }
}
