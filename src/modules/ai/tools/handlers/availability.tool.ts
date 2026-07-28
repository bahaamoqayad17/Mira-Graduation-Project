import { Injectable, Logger } from '@nestjs/common';
import { Types } from 'mongoose';
import { AvailabilityService } from '../../../bookings/availability.service';
import { BusinessesService } from '../../../businesses/businesses.service';
import { ServicesService } from '../../../services/services.service';
import { SquareApiClient } from '../../../../integrations/square/square-api.client';
import { ContextService } from '../../context/context.service';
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
  providerId?: string;
  providerName?: string;
  groupedSlotId?: string;
  multiProvider?: boolean;
  raw?: unknown;
  location_id?: string;
  serviceSlots?: Array<{
    serviceVariationId?: string;
    serviceId?: string;
    serviceName?: string;
    price?: number;
    providerId?: string;
    providerName?: string;
    teamMemberId?: string;
    durationMins?: number;
    startAt?: string;
    endAt?: string;
    startTime?: string;
    endTime?: string;
  }>;
};

type AvailabilityRequestedService = {
  id: string;
  name: string;
  price?: number | null;
  durationMins?: number | null;
};

type AvailabilityProviderSummary = {
  id?: string;
  name?: string;
};

type AvailabilityOpeningSegment = {
  serviceId?: string;
  serviceName?: string;
  price?: number | null;
  providerId?: string;
  providerName?: string;
  startTime?: string;
  endTime?: string;
  startAt?: string;
  endAt?: string;
  durationMins?: number | null;
};

type AvailabilityOpening = {
  startTime: string;
  endTime?: string;
  startAt?: string;
  endAt?: string;
  provider?: AvailabilityProviderSummary | null;
  grouped?: boolean;
  multiProvider?: boolean;
  services?: AvailabilityOpeningSegment[];
};

type AvailabilityDayRow = {
  date: string;
  slots?: AvailabilityTimeSlot[];
  businessHours?: {
    open: string;
    close: string;
  };
  serviceId?: string;
  serviceIds?: string[];
  totalDuration?: number;
  services?: Array<{
    id: string;
    name: string;
    price?: number | null;
    durationMins?: number | null;
  }>;
  providerId?: string;
};

type AvailabilityPresentationDay = {
  date: string;
  mode:
    | 'simple'
    | 'single_provider'
    | 'multi_provider'
    | 'grouped_services'
    | 'grouped_multi_provider';
  slotCount: number;
  slots: string[];
  windows: Array<{ start: string; end: string }>;
  providerWindows: Array<{
    provider: string;
    slotCount: number;
    windows: Array<{ start: string; end: string }>;
  }>;
  openings: Array<{
    start: string;
    end?: string;
    provider?: string | null;
    grouped?: boolean;
    multiProvider?: boolean;
    services: Array<{
      service: string;
      price?: number | null;
      provider?: string | null;
      start?: string;
      end?: string;
      durationMins?: number | null;
    }>;
  }>;
};

type AvailabilityToolData = {
  source: 'native' | 'square';
  scope: 'day' | 'range';
  startDate: string;
  endDate: string;
  request: {
    serviceIds: string[];
    providerId?: string;
  };
  services: AvailabilityRequestedService[];
  primaryService?: AvailabilityRequestedService;
  provider?: AvailabilityProviderSummary | null;
  days: Array<{
    date: string;
    businessHours?: {
      open: string;
      close: string;
    };
    openings: AvailabilityOpening[];
  }>;
  presentation: {
    kind: 'availability';
    replyCase:
      | 'simple'
      | 'single_provider_week'
      | 'multi_provider_week'
      | 'grouped_services'
      | 'grouped_multi_provider';
    service: string;
    price?: number | null;
    provider?: string | null;
    hasOpenings: boolean;
    header: {
      service: string;
      price?: number | null;
      provider?: string | null;
      services?: Array<{
        service: string;
        price?: number | null;
      }>;
    };
    guidance: {
      useWarmOpener: true;
      openerStyle: 'short_hospitality_acknowledgement';
      closingStyle: 'guided_selection';
      preferredClosing: string;
    };
    renderHints: {
      omitClosedDays: true;
      omitNoOpeningDays: true;
      useWeekdayDateLabels: true;
      useProviderWindowsWhenPresent: boolean;
      useGroupedSegmentsWhenPresent: boolean;
      compressDenseAvailability: boolean;
    };
    days: AvailabilityPresentationDay[];
  };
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
              'Provider memberId when a specific staff provider is selected. Omit only for any-provider or grouped multi-provider openings.',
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
    private contextService: ContextService,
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
      const requestedServices = await this.loadRequestedServices(
        normalizedServiceIds,
        businessId,
      );
      const providerNameLookup = await this.buildProviderNameLookup(businessId);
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
            requestedServices,
            providerNameLookup,
          );
        }
      return this.getNativeAvailabilityRange(
          businessId,
          effectiveRange!.startDate,
          effectiveRange!.endDate,
          serviceIdOrIds,
          requestedProviderId,
          requestedServices,
          providerNameLookup,
          this.extractText(business?.timezone) || 'UTC',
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
          requestedServices,
          providerNameLookup,
        );
      }

      // Native availability service
      const availability = await this.availabilityService.getAvailableSlots(
        businessId,
        date,
        serviceIdOrIds,
        requestedProviderId,
      );

      return this.buildAvailabilityToolResult({
        source: 'native',
        scope: 'day',
        startDate: date,
        endDate: date,
        requestedProviderId,
        requestedServices,
        days: [availability],
        providerNameLookup,
        timezone: this.extractText(business?.timezone) || 'UTC',
      });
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
    requestedServices: AvailabilityRequestedService[] = [],
    providerNameLookup: Map<string, string> = new Map(),
    timezone = 'UTC',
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

    return this.buildAvailabilityToolResult({
      source: 'native',
      scope: 'range',
      startDate,
      endDate,
      requestedProviderId: providerId,
      requestedServices,
      providerNameLookup,
      timezone,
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
    });
  }

  /**
   * Get single-day availability from Square Bookings API.
   */
  private async getSquareAvailability(
    business: any,
    date: string,
    serviceIdOrIds: string | string[],
    providerId?: string,
    requestedServices: AvailabilityRequestedService[] = [],
    providerNameLookup: Map<string, string> = new Map(),
  ): Promise<ToolResult> {
    return this.getSquareAvailabilityRange(
      business,
      date,
      date,
      serviceIdOrIds,
      providerId,
      requestedServices,
      providerNameLookup,
    );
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
    requestedServices: AvailabilityRequestedService[] = [],
    providerNameLookup: Map<string, string> = new Map(),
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
      providerNameLookup,
    );
    for (const row of mappedSlots) {
      if (!byDate.has(row.date)) continue;
      byDate.get(row.date)!.push(row.slot);
    }

    return this.buildAvailabilityToolResult({
      source: 'square',
      scope: startDate === endDate ? 'day' : 'range',
      startDate,
      endDate,
      requestedProviderId: effectiveProviderId,
      requestedServices,
      timezone: this.extractText(business?.timezone) || 'UTC',
      days: requestedDates.map((date) => ({
        date,
        slots: byDate.get(date) ?? [],
        providerId: effectiveProviderId,
      })),
    });
  }

  private async loadRequestedServices(
    serviceIds: string[],
    businessId: Types.ObjectId,
  ): Promise<AvailabilityRequestedService[]> {
    const services = await Promise.all(
      serviceIds.map((serviceId) => this.servicesService.findOne(serviceId, businessId)),
    );

    return services.map((service) => ({
      id: service._id?.toString?.() ?? '',
      name: service.name,
      price: typeof service.price === 'number' ? service.price : null,
      durationMins:
        typeof service.durationMins === 'number' ? service.durationMins : null,
    }));
  }

  private buildAvailabilityToolResult(params: {
    source: 'native' | 'square';
    scope: 'day' | 'range';
    startDate: string;
    endDate: string;
    requestedProviderId?: string;
    requestedServices: AvailabilityRequestedService[];
    days: AvailabilityDayRow[];
    providerNameLookup?: Map<string, string>;
    timezone: string;
  }): ToolResult {
    const providerNameLookup = params.providerNameLookup ?? new Map();
    const normalizedDays = params.days.map((day) =>
      this.normalizeAvailabilityDay(
        day,
        params.requestedServices,
        providerNameLookup,
        params.timezone,
      ),
    );
    const sharedProvider = this.resolveSharedProvider(normalizedDays);
    const nonEmptyPresentationDays = normalizedDays
      .filter((day) => day.openings.length > 0)
      .map((day) => this.buildPresentationDay(day, sharedProvider));
    const primaryService = params.requestedServices[0];
    const presentationService =
      params.requestedServices.length > 1
        ? this.buildCombinedServiceLabel(params.requestedServices)
        : primaryService?.name ??
          this.buildCombinedServiceLabel(params.requestedServices);
    const presentationPrice =
      params.requestedServices.length === 1 ? (primaryService?.price ?? null) : null;
    const presentationProvider = sharedProvider?.name ?? null;
    const replyCase = this.resolvePresentationReplyCase(nonEmptyPresentationDays);

    const data: AvailabilityToolData = {
      source: params.source,
      scope: params.scope,
      startDate: params.startDate,
      endDate: params.endDate,
      request: {
        serviceIds: params.requestedServices.map((service) => service.id),
        providerId: params.requestedProviderId,
      },
      services: params.requestedServices,
      primaryService,
      provider: sharedProvider,
      days: normalizedDays,
      presentation: {
        kind: 'availability',
        replyCase,
        service: presentationService,
        price: presentationPrice,
        provider: presentationProvider,
        hasOpenings: nonEmptyPresentationDays.length > 0,
        header: {
          service: presentationService,
          price: presentationPrice,
          provider: presentationProvider,
          services: params.requestedServices.map((service) => ({
            service: service.name,
            price:
              typeof service.price === 'number' ? service.price : null,
          })),
        },
        guidance: {
          useWarmOpener: true,
          openerStyle: 'short_hospitality_acknowledgement',
          closingStyle: 'guided_selection',
          preferredClosing:
            "If one of those times suits you, let me know which one works best and I'll take care of it.",
        },
        renderHints: {
          omitClosedDays: true,
          omitNoOpeningDays: true,
          useWeekdayDateLabels: true,
          useProviderWindowsWhenPresent: nonEmptyPresentationDays.some(
            (day) => day.providerWindows.length > 0,
          ),
          useGroupedSegmentsWhenPresent: nonEmptyPresentationDays.some((day) =>
            day.openings.some(
              (opening) =>
                opening.grouped || (opening.services?.length ?? 0) > 1,
            ),
          ),
          compressDenseAvailability: true,
        },
        days: nonEmptyPresentationDays,
      },
    };

    return {
      success: true,
      data,
    };
  }

  private normalizeAvailabilityDay(
    day: AvailabilityDayRow,
    requestedServices: AvailabilityRequestedService[],
    providerNameLookup: Map<string, string>,
    timezone: string,
  ): AvailabilityToolData['days'][number] {
    const openings = (day.slots ?? [])
      .filter(
        (slot): slot is AvailabilityTimeSlot & { startTime: string } =>
          slot.available !== false && typeof slot.startTime === 'string',
      )
      .sort((left, right) => left.startTime.localeCompare(right.startTime))
      .map((slot) =>
        this.normalizeAvailabilityOpening(
          slot,
          requestedServices,
          day,
          providerNameLookup,
          timezone,
        ),
      );

    return {
      date: day.date,
      businessHours: day.businessHours,
      openings,
    };
  }

  private normalizeAvailabilityOpening(
    slot: AvailabilityTimeSlot & { startTime: string },
    requestedServices: AvailabilityRequestedService[],
    day: AvailabilityDayRow,
    providerNameLookup: Map<string, string>,
    timezone: string,
  ): AvailabilityOpening {
    const providerId =
      slot.providerId ||
      slot.serviceSlots?.find((serviceSlot) => !!serviceSlot.providerId)?.providerId ||
      day.providerId;
    const providerName =
      slot.providerName ||
      slot.serviceSlots?.find((serviceSlot) => !!serviceSlot.providerName)
        ?.providerName ||
      (providerId ? providerNameLookup.get(providerId) : undefined);

    const services =
      slot.serviceSlots?.map((serviceSlot) => ({
        serviceId: serviceSlot.serviceId,
        serviceName: serviceSlot.serviceName,
        price:
          typeof serviceSlot.price === 'number'
            ? serviceSlot.price
            : this.findRequestedServicePrice(
                requestedServices,
                serviceSlot.serviceId,
                serviceSlot.serviceName,
              ),
        providerId: serviceSlot.providerId ?? serviceSlot.teamMemberId,
        providerName:
          serviceSlot.providerName ??
          (serviceSlot.providerId
            ? providerNameLookup.get(serviceSlot.providerId)
            : undefined) ??
          (serviceSlot.teamMemberId
            ? providerNameLookup.get(serviceSlot.teamMemberId)
            : undefined) ??
          providerName ??
          undefined,
        startTime: serviceSlot.startTime ?? this.isoToHHmm(serviceSlot.startAt),
        endTime: serviceSlot.endTime ?? this.isoToHHmm(serviceSlot.endAt),
        startAt:
          serviceSlot.startAt ??
          this.localDateTimeToUtcIso(
            day.date,
            serviceSlot.startTime ?? this.isoToHHmm(serviceSlot.startAt),
            timezone,
          ),
        endAt:
          serviceSlot.endAt ??
          this.localDateTimeToUtcIso(
            day.date,
            serviceSlot.endTime ?? this.isoToHHmm(serviceSlot.endAt),
            timezone,
          ),
        durationMins:
          typeof serviceSlot.durationMins === 'number'
            ? serviceSlot.durationMins
            : null,
      })) ?? [];

    const openingStartAt =
      services.find((service) => typeof service.startAt === 'string')?.startAt ??
      this.localDateTimeToUtcIso(day.date, slot.startTime, timezone);
    const openingEndAt =
      services.find((service) => typeof service.endAt === 'string')?.endAt ??
      this.localDateTimeToUtcIso(day.date, slot.endTime ?? undefined, timezone);

    return {
      startTime: slot.startTime,
      endTime: slot.endTime ?? undefined,
      startAt: openingStartAt,
      endAt: openingEndAt,
      provider:
        providerId || providerName
          ? {
              id: providerId,
              name: providerName,
            }
          : null,
      grouped: !!slot.groupedSlotId,
      multiProvider: !!slot.multiProvider,
      services,
    };
  }

  private resolveSharedProvider(
    days: AvailabilityToolData['days'],
  ): AvailabilityProviderSummary | null {
    const providers = new Map<string, AvailabilityProviderSummary>();

    for (const day of days) {
      for (const opening of day.openings) {
        if (opening.provider?.name) {
          const key = `${opening.provider.id ?? ''}:${opening.provider.name}`;
          providers.set(key, opening.provider);
        }
      }
    }

    if (providers.size === 1) {
      return Array.from(providers.values())[0];
    }

    return null;
  }

  private buildPresentationDay(
    day: AvailabilityToolData['days'][number],
    sharedProvider: AvailabilityProviderSummary | null,
  ): AvailabilityPresentationDay {
    const slotTimes = day.openings.map((opening) => opening.startTime);
    const providerWindows = this.buildProviderWindows(day.openings);
    const hasGroupedServices = day.openings.some(
      (opening) => (opening.services?.length ?? 0) > 1 || opening.grouped,
    );
    const uniqueProviders = new Set(
      day.openings
        .flatMap((opening) => {
          const names: string[] = [];
          if (opening.provider?.name) {
            names.push(opening.provider.name);
          }

          for (const service of opening.services ?? []) {
            if (service.providerName) {
              names.push(service.providerName);
            }
          }

          return names;
        })
        .filter(Boolean),
    );

    let mode: AvailabilityPresentationDay['mode'] = 'simple';
    if (hasGroupedServices && uniqueProviders.size > 1) {
      mode = 'grouped_multi_provider';
    } else if (hasGroupedServices) {
      mode = 'grouped_services';
    } else if (uniqueProviders.size > 1) {
      mode = 'multi_provider';
    } else if (sharedProvider?.name || uniqueProviders.size === 1) {
      mode = 'single_provider';
    }

    return {
      date: day.date,
      mode,
      slotCount: day.openings.length,
      slots: slotTimes,
      windows:
        mode === 'simple' ||
        mode === 'single_provider' ||
        mode === 'grouped_services'
          ? this.buildTimeWindows(slotTimes)
          : [],
      providerWindows,
      openings: day.openings.map((opening) => ({
        start: opening.startTime,
        end: opening.endTime,
        provider: opening.provider?.name ?? null,
        grouped: opening.grouped,
        multiProvider: opening.multiProvider,
        services: (opening.services ?? []).map((service) => ({
          service: service.serviceName ?? 'Service',
          price: service.price ?? null,
          provider: service.providerName ?? null,
          start: service.startTime,
          end: service.endTime,
          durationMins: service.durationMins ?? null,
        })),
      })),
    };
  }

  private resolvePresentationReplyCase(
    days: AvailabilityPresentationDay[],
  ): AvailabilityToolData['presentation']['replyCase'] {
    if (days.some((day) => day.mode === 'grouped_multi_provider')) {
      return 'grouped_multi_provider';
    }

    if (days.some((day) => day.mode === 'grouped_services')) {
      return 'grouped_services';
    }

    if (days.some((day) => day.mode === 'multi_provider')) {
      return 'multi_provider_week';
    }

    if (days.some((day) => day.mode === 'single_provider')) {
      return 'single_provider_week';
    }

    return 'simple';
  }

  private buildProviderWindows(
    openings: AvailabilityOpening[],
  ): AvailabilityPresentationDay['providerWindows'] {
    const byProvider = new Map<string, string[]>();

    for (const opening of openings) {
      const providerName = opening.provider?.name;
      if (!providerName) {
        continue;
      }

      if (!byProvider.has(providerName)) {
        byProvider.set(providerName, []);
      }

      byProvider.get(providerName)!.push(opening.startTime);
    }

    return Array.from(byProvider.entries()).map(([provider, slots]) => ({
      provider,
      slotCount: slots.length,
      windows: this.buildTimeWindows(slots),
    }));
  }

  private buildCombinedServiceLabel(
    services: AvailabilityRequestedService[],
  ): string {
    const labels = services
      .map((service) => service.name?.trim())
      .filter((value): value is string => !!value);

    if (labels.length === 0) {
      return 'Service';
    }

    if (labels.length === 1) {
      return labels[0];
    }

    return labels.join(' + ');
  }

  private findRequestedServicePrice(
    services: AvailabilityRequestedService[],
    serviceId?: string,
    serviceName?: string,
  ): number | null {
    const match = services.find((service) => {
      if (serviceId && service.id === serviceId) {
        return true;
      }

      if (serviceName && service.name === serviceName) {
        return true;
      }

      return false;
    });

    return typeof match?.price === 'number' ? match.price : null;
  }

  private buildTimeWindows(
    slots: string[],
  ): Array<{ start: string; end: string }> {
    const orderedSlots = Array.from(new Set(slots))
      .filter((slot) => typeof slot === 'string' && /^\d{2}:\d{2}$/.test(slot))
      .sort((left, right) => left.localeCompare(right));

    if (orderedSlots.length === 0) {
      return [];
    }

    const stepMins = this.detectSlotStepMinutes(orderedSlots);
    const windows: Array<{ start: string; end: string }> = [];
    let currentStart = orderedSlots[0];
    let currentEnd = orderedSlots[0];

    for (let index = 1; index < orderedSlots.length; index += 1) {
      const slot = orderedSlots[index];
      const expectedNext = this.addMinutesToTime(currentEnd, stepMins);
      if (slot === expectedNext) {
        currentEnd = slot;
        continue;
      }

      windows.push({ start: currentStart, end: currentEnd });
      currentStart = slot;
      currentEnd = slot;
    }

    windows.push({ start: currentStart, end: currentEnd });
    return windows;
  }

  private detectSlotStepMinutes(slots: string[]): number {
    let smallestGap: number | null = null;

    for (let index = 1; index < slots.length; index += 1) {
      const previous = this.timeToMinutes(slots[index - 1]);
      const current = this.timeToMinutes(slots[index]);
      const diff = current - previous;
      if (diff <= 0) {
        continue;
      }

      if (smallestGap === null || diff < smallestGap) {
        smallestGap = diff;
      }
    }

    return smallestGap && smallestGap > 0 ? smallestGap : 15;
  }

  private addMinutesToTime(time: string, minutes: number): string {
    const totalMinutes = this.timeToMinutes(time) + minutes;
    const normalizedMinutes = ((totalMinutes % 1440) + 1440) % 1440;
    const hours = Math.floor(normalizedMinutes / 60);
    const mins = normalizedMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }

  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private isoToHHmm(value?: string): string | undefined {
    if (!value) {
      return undefined;
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return undefined;
    }

    return this.hhmm(date);
  }

  private localDateTimeToUtcIso(
    date?: string,
    time?: string,
    timezone?: string,
  ): string | undefined {
    if (!date || !time) {
      return undefined;
    }

    const dateMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const timeMatch = time.match(/^(\d{2}):(\d{2})$/);
    if (!dateMatch || !timeMatch) {
      return undefined;
    }

    const [, year, month, day] = dateMatch;
    const [, hour, minute] = timeMatch;

    try {
      return this.zonedTimeToUtc(
        Number(year),
        Number(month),
        Number(day),
        Number(hour),
        Number(minute),
        0,
        this.resolveTimezone(timezone),
      ).toISOString();
    } catch {
      return undefined;
    }
  }

  private resolveTimezone(timezone?: string): string {
    const candidate = timezone?.trim() || 'UTC';
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(
        new Date(),
      );
      return candidate;
    } catch {
      return 'UTC';
    }
  }

  private getDatePartsInTimezone(
    date: Date,
    timezone: string,
  ): {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
  } {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const pick = (type: string) =>
      Number(parts.find((part) => part.type === type)?.value ?? '0');

    return {
      year: pick('year'),
      month: pick('month'),
      day: pick('day'),
      hour: pick('hour'),
      minute: pick('minute'),
      second: pick('second'),
    };
  }

  private getTimezoneOffsetMs(date: Date, timezone: string): number {
    const parts = this.getDatePartsInTimezone(date, timezone);
    const asUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );
    return asUtc - date.getTime();
  }

  private zonedTimeToUtc(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number,
    timezone: string,
  ): Date {
    const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
    const offset = this.getTimezoneOffsetMs(new Date(utcGuess), timezone);
    return new Date(utcGuess - offset);
  }

  private formatShortDateLabel(date: string, timezone: string): string {
    const startOfDay = this.localDateTimeToUtcIso(date, '00:00', timezone);
    if (!startOfDay) {
      return date;
    }

    const parsed = new Date(startOfDay);
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(parsed);
  }

  private formatWeekdayLabel(date: string, timezone: string): string | undefined {
    const startOfDay = this.localDateTimeToUtcIso(date, '00:00', timezone);
    if (!startOfDay) {
      return undefined;
    }

    const parsed = new Date(startOfDay);
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
    }).format(parsed);
  }

  private toDisplayTime(time: string): string {
    const [hoursRaw, minutesRaw] = time.split(':');
    const hours = Number(hoursRaw);
    const minutes = Number(minutesRaw);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
      return time;
    }

    const suffix = hours >= 12 ? 'pm' : 'am';
    const hour12 = hours % 12 || 12;
    return minutes === 0
      ? `${hour12}${suffix}`
      : `${hour12}:${String(minutes).padStart(2, '0')}${suffix}`;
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
    providerNameLookup: Map<string, string>,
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
          providerId: seg.team_member_id,
          providerName: providerNameLookup.get(seg.team_member_id),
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
      const uniqueProviderIds = Array.from(
        new Set(
          serviceSlots
            .map((serviceSlot) => serviceSlot.providerId)
            .filter((value): value is string => !!value),
        ),
      );
      const sharedProviderId =
        uniqueProviderIds.length === 1 ? uniqueProviderIds[0] : undefined;
      const sharedProviderName = sharedProviderId
        ? providerNameLookup.get(sharedProviderId)
        : undefined;

      out.push({
        date: dateKey,
        slot: {
          startTime: this.hhmm(startDate),
          endTime: this.hhmm(endDate),
          available: true,
          providerId: sharedProviderId,
          providerName: sharedProviderName,
          multiProvider: uniqueProviderIds.length > 1,
          raw: slot,
          location_id: slot.location_id,
          serviceSlots: serviceSlots.length ? serviceSlots : undefined,
        },
      });
    }
    return out;
  }

  private async buildProviderNameLookup(
    businessId: Types.ObjectId,
  ): Promise<Map<string, string>> {
    try {
      const context = await this.contextService.buildContext(businessId);
      const lookup = new Map<string, string>();

      for (const provider of context.providers ?? []) {
        if (provider._id) {
          lookup.set(provider._id, provider.name);
        }
        if (provider.squareTeamMemberId) {
          lookup.set(provider.squareTeamMemberId, provider.name);
        }
      }

      return lookup;
    } catch (error) {
      this.logger.log('Failed building provider name lookup for availability', error);
      return new Map();
    }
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
