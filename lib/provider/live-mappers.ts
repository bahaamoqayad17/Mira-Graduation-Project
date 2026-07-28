import type {
  ProviderAvailabilityDay,
  ProviderAvailabilityPageData,
  ProviderAvailabilityResponse,
  ProviderBookingItem,
  ProviderBookingsSummaryResponse,
  ProviderBusinessOption,
  ProviderDashboardOverviewResponse,
  ProviderGuestItem,
  ProviderGuestListResponse,
  ProviderGuestViewItem,
  ProviderGuestsPageData,
  ProviderGuestsSummaryResponse,
  ProviderScheduleMetric,
  ProviderSchedulePageData,
  ProviderSchedulePlannerDay,
  ProviderSchedulePlannerEvent,
  ProviderScheduleTimelineItem,
  ProviderServiceViewItem,
  ProviderServicesPageData,
  ProviderServicesResponse,
  ProviderWaitlistItem,
  ProviderWaitlistListResponse,
  ProviderWaitlistPageData,
  ProviderWaitlistSummaryResponse,
  ProviderWaitlistViewItem,
} from "@/types/provider";
import type { ApiDaySchedule } from "@/types/availability";

const DAY_LABELS = [
  { short: "Sun", full: "Sunday" },
  { short: "Mon", full: "Monday" },
  { short: "Tue", full: "Tuesday" },
  { short: "Wed", full: "Wednesday" },
  { short: "Thu", full: "Thursday" },
  { short: "Fri", full: "Friday" },
  { short: "Sat", full: "Saturday" },
] as const;

const resolveActiveBusiness = (
  businesses: ProviderBusinessOption[],
  businessId?: string | null,
) =>
  businesses.find(
    (item) => item.businessId === businessId || item.id === businessId,
  ) ??
  businesses[0] ??
  null;

const formatCurrency = (amount: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

const formatDateTime = (iso: string | null) => {
  if (!iso) return "-";
  return `${formatDate(iso)} at ${formatTime(iso)}`;
};

const formatCurrencyCompact = (amount: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

const toIsoDay = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const buildPlannerDays = (
  activeMonth: Date,
  summaryDays: ProviderBookingsSummaryResponse["days"],
): ProviderSchedulePlannerDay[] => {
  const year = activeMonth.getFullYear();
  const month = activeMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const summaryMap = new Map(summaryDays.map((item) => [item.date, item]));

  return Array.from({ length: daysInMonth }, (_, index) => {
    const dayNumber = index + 1;
    const dateValue = new Date(year, month, dayNumber);
    const dateKey = toIsoDay(dateValue);
    const dayMeta = DAY_LABELS[dateValue.getDay()];
    const summary = summaryMap.get(dateKey);

    return {
      key: dateKey,
      label: dayMeta.short,
      full: dayMeta.full,
      date: String(dayNumber),
      dayNumber,
      occupancy:
        summary && summary.completedCount + summary.confirmedCount > 0
          ? `${summary.completedCount + summary.confirmedCount} booked`
          : "Open",
      revenue: formatCurrency(summary?.expectedRevenue ?? 0),
      dateValue: dateValue.toISOString(),
    };
  });
};

const mapPlannerEvents = (
  bookings: ProviderBookingItem[],
): ProviderSchedulePlannerEvent[] =>
  bookings.map((booking) => {
    const start = new Date(booking.startAt);
    const end = new Date(booking.endAt);
    const durationMinutes = Math.max(
      30,
      Math.round((end.getTime() - start.getTime()) / 60000),
    );

    return {
      id: `booking-${booking.id}`,
      bookingId: booking.id,
      dayKey: toIsoDay(start),
      start: formatTime(booking.startAt),
      durationMinutes,
      title: booking.customer.name,
      subtitle: booking.service.name,
      meta: formatCurrency(booking.amount, booking.currency),
      status:
        booking.status === "completed" ||
        booking.status === "in_progress" ||
        booking.status === "confirmed"
          ? booking.status
          : "holding",
    };
  });

const mapTimeline = (bookings: ProviderBookingItem[]): ProviderScheduleTimelineItem[] =>
  bookings
    .slice()
    .sort(
      (left, right) =>
        new Date(left.startAt).getTime() - new Date(right.startAt).getTime(),
    )
    .map((booking) => ({
      id: booking.id,
      customerName: booking.customer.name,
      serviceName: booking.service.name,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      amountLabel: formatCurrency(booking.amount, booking.currency),
      startAt: booking.startAt,
      endAt: booking.endAt,
      checkedInAt: booking.checkedInAt,
      checkedOutAt: booking.checkedOutAt,
    }));

export const mapProviderSchedulePageData = (input: {
  businesses: ProviderBusinessOption[];
  overview: ProviderDashboardOverviewResponse;
  summary: ProviderBookingsSummaryResponse;
  bookings: ProviderBookingItem[];
  warning?: string;
}): ProviderSchedulePageData => {
  const { businesses, overview, summary, bookings, warning } = input;
  const activeMonth = new Date();
  const plannerDays = buildPlannerDays(activeMonth, summary.days);
  const selectedDayKey = toIsoDay(new Date());
  const activeBusiness = resolveActiveBusiness(businesses, overview.business.id);

  const metrics: ProviderScheduleMetric[] = [
    {
      label: "Completed so far",
      value: String(summary.stats.completed),
      note: "Finished appointments inside the selected range.",
      tone: "green",
    },
    {
      label: "Confirmed upcoming",
      value: String(summary.stats.confirmedUpcoming),
      note: "Appointments still expected to happen.",
      tone: "blue",
    },
    {
      label: "Recoverable windows",
      value: String(overview.stats.openSlotsToday),
      note: "Open time still visible in today's calendar.",
      tone: "amber",
    },
    {
      label: "Waitlist momentum",
      value: String(overview.stats.providerWaitlistCount),
      note: "Assigned waitlist demand tied to this provider.",
      tone: "violet",
    },
  ];

  return {
    businessName: overview.business.name,
    providerName:
      overview.provider.displayName ||
      activeBusiness?.providerDisplayName ||
      "Provider",
    timezone: overview.business.timezone,
    currency: overview.business.currency,
    businessHoursLabel: overview.todayCalendar.businessHours.enabled
      ? `${overview.todayCalendar.businessHours.open} - ${overview.todayCalendar.businessHours.close}`
      : "Closed today",
    availabilityLabel: `${overview.todayCalendar.providerAvailability.startTime} - ${overview.todayCalendar.providerAvailability.endTime}`,
    metrics,
    summary,
    plannerDays,
    plannerEvents: mapPlannerEvents(bookings),
    selectedDayKey,
    selectedDayOpenBlocks: overview.todayCalendar.openBlocks,
    selectedDayClosedBlocks: overview.todayCalendar.closedBlocks,
    timeline: mapTimeline(bookings),
    warning,
  };
};

const mapWaitlistItem = (
  item: ProviderWaitlistItem,
  currency: string,
): ProviderWaitlistViewItem => ({
  id: item.id,
  guestName: item.customer.name,
  serviceName: item.service.name,
  servicePriceLabel: formatCurrency(item.service.price, currency),
  requestedWindow:
    item.preferredTimeRanges.length > 0
      ? item.preferredTimeRanges.join(", ")
      : "Flexible",
  preferredDateLabel: item.preferredDate ? formatDate(item.preferredDate) : "Open date",
  assignmentScopeLabel:
    item.assignmentScope === "eligible_unassigned"
      ? "Eligible unassigned"
      : item.assignmentScope === "assigned"
        ? "Assigned"
        : "Relevant",
  providerLabel: item.provider.name || "Auto-match eligible",
  status: item.status,
  note: item.note || "No extra note added.",
  createdAtLabel: formatDateTime(item.createdAt),
});

export const mapProviderWaitlistPageData = (input: {
  businesses: ProviderBusinessOption[];
  currentBusinessId?: string | null;
  summary: ProviderWaitlistSummaryResponse;
  items: ProviderWaitlistItem[];
  pagination?: ProviderWaitlistListResponse["pagination"];
  warning?: string;
}): ProviderWaitlistPageData => {
  const { businesses, currentBusinessId, summary, items, pagination, warning } =
    input;
  const activeBusiness = resolveActiveBusiness(businesses, currentBusinessId);
  const currency = activeBusiness?.currency || "USD";
  const mappedItems = items.map((item) => mapWaitlistItem(item, currency));
  const strongestMatch = mappedItems[0] ?? null;

  return {
    businessName: activeBusiness?.businessName || "Provider business",
    providerName: activeBusiness?.providerDisplayName || "Provider",
    currency,
    metrics: [
      {
        label: "Assigned waiting",
        value: String(summary.stats.assignedWaiting),
        note: "Waitlist entries already tied to this provider.",
        tone: "amber",
      },
      {
        label: "Eligible unassigned",
        value: String(summary.stats.eligibleUnassigned),
        note: "Guests that could still be routed here.",
        tone: "blue",
      },
      {
        label: "Today's queue",
        value: String(summary.stats.todayQueue),
        note: "Entries that matter most for today's recovery.",
        tone: "violet",
      },
      {
        label: "Expected value",
        value: formatCurrency(summary.stats.expectedRevenue, currency),
        note: "Visible revenue sitting in the current waitlist.",
        tone: "green",
      },
    ],
    strongestMatch,
    items: mappedItems,
    pagination,
    warning,
  };
};

const DAY_META = [
  { key: "sun", label: "Sunday", shortLabel: "Sun" },
  { key: "mon", label: "Monday", shortLabel: "Mon" },
  { key: "tue", label: "Tuesday", shortLabel: "Tue" },
  { key: "wed", label: "Wednesday", shortLabel: "Wed" },
  { key: "thu", label: "Thursday", shortLabel: "Thu" },
  { key: "fri", label: "Friday", shortLabel: "Fri" },
  { key: "sat", label: "Saturday", shortLabel: "Sat" },
] as const;

const toAvailabilityDay = (
  day: ApiDaySchedule | undefined,
  dayNumber: number,
): ProviderAvailabilityDay => {
  const meta = DAY_META[dayNumber];

  return {
    key: meta.key,
    label: meta.label,
    shortLabel: meta.shortLabel,
    enabled: day?.enabled ?? false,
    open: day?.open ?? "09:00",
    close: day?.close ?? "17:00",
    breaks: (day?.breaks ?? []).map((item, index) => ({
      id: `${meta.key}-break-${index}`,
      label: item.label || `Break ${index + 1}`,
      start: item.start,
      end: item.end,
    })),
  };
};

const mapAvailabilityWeek = (days: ApiDaySchedule[] | undefined) => {
  const map = new Map((days ?? []).map((item) => [item.day, item]));
  return DAY_META.map((_, dayNumber) => toAvailabilityDay(map.get(dayNumber), dayNumber));
};

const getWeeklyHours = (days: ProviderAvailabilityDay[]) =>
  days.reduce((total, day) => {
    if (!day.enabled) return total;
    const minutes =
      Math.max(0, getMinutes(day.close) - getMinutes(day.open)) -
      day.breaks.reduce(
        (breakTotal, item) =>
          breakTotal + Math.max(0, getMinutes(item.end) - getMinutes(item.start)),
        0,
      );
    return total + minutes / 60;
  }, 0);

const getMinutes = (value: string) => {
  const [hour, minute] = value.split(":").map((part) => Number.parseInt(part, 10));
  return hour * 60 + minute;
};

export const mapProviderAvailabilityPageData = (input: {
  businesses: ProviderBusinessOption[];
  currentBusinessId?: string | null;
  availability: ProviderAvailabilityResponse;
  warning?: string;
}): ProviderAvailabilityPageData => {
  const { businesses, currentBusinessId, availability, warning } = input;
  const activeBusiness = resolveActiveBusiness(businesses, currentBusinessId);
  const providerAvailability = mapAvailabilityWeek(
    availability.providerAvailability ?? availability.weekly,
  );
  const businessHours = mapAvailabilityWeek(
    availability.businessHours ?? availability.weekly,
  );
  const protectedBlocks = providerAvailability.reduce(
    (total, day) => total + day.breaks.length,
    0,
  );
  const enabledDays = providerAvailability.filter((day) => day.enabled).length;
  const weeklyHours = getWeeklyHours(providerAvailability);

  return {
    businessName: activeBusiness?.businessName || "Provider business",
    providerName: activeBusiness?.providerDisplayName || "Provider",
    timezone: activeBusiness?.timezone || "UTC",
    currency: activeBusiness?.currency || "USD",
    businessHours,
    providerAvailability,
    metrics: [
      {
        label: "Enabled days",
        value: String(enabledDays),
        note: "Days currently open for this provider.",
        tone: "blue",
      },
      {
        label: "Weekly hours",
        value: `${weeklyHours.toFixed(1)}h`,
        note: "Working hours after subtracting protected breaks.",
        tone: "green",
      },
      {
        label: "Protected blocks",
        value: String(protectedBlocks),
        note: "Breaks and protected time inside the current week.",
        tone: "violet",
      },
      {
        label: "Business days",
        value: String(businessHours.filter((day) => day.enabled).length),
        note: "Business-wide operating days returned by the API.",
        tone: "amber",
      },
    ],
    warning,
  };
};

const getNumeric = (...values: Array<number | null | undefined>) =>
  values.find((value) => typeof value === "number" && Number.isFinite(value)) ?? 0;

const mapGuestItem = (
  guest: ProviderGuestItem,
  currency: string,
): ProviderGuestViewItem => ({
  id: guest.id,
  name: guest.name,
  email: guest.email || "-",
  phone: guest.mobile_number || "-",
  totalBookings: getNumeric(guest.totalBookings),
  completedBookings: getNumeric(guest.completedBookings),
  cancelledBookings: getNumeric(guest.cancelledBookings),
  revenueLabel: formatCurrencyCompact(
    getNumeric(guest.actualRevenueGenerated),
    currency,
  ),
  expectedRevenueLabel: formatCurrencyCompact(
    getNumeric(guest.expectedRevenueGenerated, guest.actualRevenueGenerated),
    currency,
  ),
  lastBookingLabel: guest.lastBookingAt ? formatDateTime(guest.lastBookingAt) : "-",
  lastSeenLabel: guest.lastConversationAt ? formatDateTime(guest.lastConversationAt) : "-",
});

export const mapProviderGuestsPageData = (input: {
  businesses: ProviderBusinessOption[];
  currentBusinessId?: string | null;
  summary: ProviderGuestsSummaryResponse;
  guests: ProviderGuestItem[];
  pagination?: ProviderGuestListResponse["pagination"];
  warning?: string;
}): ProviderGuestsPageData => {
  const { businesses, currentBusinessId, summary, guests, pagination, warning } = input;
  const activeBusiness = resolveActiveBusiness(businesses, currentBusinessId);
  const currency = activeBusiness?.currency || "USD";
  const mappedGuests = guests.map((guest) => mapGuestItem(guest, currency));

  return {
    businessName: activeBusiness?.businessName || "Provider business",
    providerName: activeBusiness?.providerDisplayName || "Provider",
    currency,
    metrics: [
      {
        label: "Visible guests",
        value: String(summary.stats?.totalGuests ?? mappedGuests.length),
        note: "Guests returned in the current provider scope.",
        tone: "blue",
      },
      {
        label: "Repeat guests",
        value: String(summary.stats?.repeatGuests ?? 0),
        note: "Guests showing repeated booking behavior.",
        tone: "green",
      },
      {
        label: "Likely returning",
        value: String(summary.stats?.likelyReturning ?? 0),
        note: "Guests most likely to book again soon.",
        tone: "violet",
      },
      {
        label: "Lifetime value",
        value: formatCurrencyCompact(summary.stats?.lifetimeValue ?? 0, currency),
        note: "Visible revenue captured across these guest relationships.",
        tone: "amber",
      },
    ],
    guests: mappedGuests,
    pagination,
    warning,
  };
};

const normalizeServiceAmount = (service: {
  price?: number;
  priceCents?: number;
}) => {
  if (typeof service.price === "number") return service.price;
  if (typeof service.priceCents === "number") return service.priceCents / 100;
  return 0;
};

const normalizeServiceDuration = (service: {
  durationMinutes?: number;
  durationMins?: number;
}) => service.durationMinutes ?? service.durationMins ?? 0;

const normalizeServiceAssigned = (service: {
  isAssigned?: boolean;
  enabled?: boolean;
  assigned?: boolean;
}) => Boolean(service.isAssigned ?? service.enabled ?? service.assigned ?? false);

const mapServiceItem = (
  service: NonNullable<ProviderServicesResponse["allBusinessServices"]>[number],
  currency: string,
  assignedIds: Set<string>,
): ProviderServiceViewItem => ({
  id: service.id,
  name: service.name,
  durationLabel: `${normalizeServiceDuration(service)} min`,
  priceLabel: formatCurrencyCompact(normalizeServiceAmount(service), currency),
  assigned: assignedIds.has(service.id) || normalizeServiceAssigned(service),
  demandLabel: service.demandLabel || "Standard demand",
});

export const mapProviderServicesPageData = (input: {
  businesses: ProviderBusinessOption[];
  currentBusinessId?: string | null;
  services: ProviderServicesResponse;
  warning?: string;
}): ProviderServicesPageData => {
  const { businesses, currentBusinessId, services, warning } = input;
  const activeBusiness = resolveActiveBusiness(businesses, currentBusinessId);
  const currency = activeBusiness?.currency || "USD";

  const assignedServices = services.assignedServices ?? [];
  const assignedIds = new Set(assignedServices.map((service) => service.id));
  const allServices =
    services.allBusinessServices && services.allBusinessServices.length > 0
      ? services.allBusinessServices
      : assignedServices;
  const mappedServices = allServices.map((service) =>
    mapServiceItem(service, currency, assignedIds),
  );
  const assignedCount =
    services.stats?.assignedCount ??
    mappedServices.filter((service) => service.assigned).length;
  const activeAssignedCount =
    services.stats?.activeAssignedCount ??
    mappedServices.filter((service) => service.assigned).length;
  const topDemand =
    services.stats?.topDemandServiceName ||
    mappedServices.find((service) => service.assigned)?.name ||
    "Not available yet";
  const highestTicket =
    services.stats?.highestTicketAmount ??
    Math.max(0, ...allServices.map((service) => normalizeServiceAmount(service)));

  return {
    businessName: activeBusiness?.businessName || "Provider business",
    providerName: activeBusiness?.providerDisplayName || "Provider",
    currency,
    metrics: [
      {
        label: "Assigned services",
        value: String(assignedCount),
        note: "Services currently enabled for this provider.",
        tone: "blue",
      },
      {
        label: "Top demand",
        value: topDemand,
        note: "Most in-demand service returned by the current API.",
        tone: "green",
      },
      {
        label: "Highest ticket",
        value: formatCurrencyCompact(highestTicket, currency),
        note: "Largest service value visible in this business scope.",
        tone: "amber",
      },
      {
        label: "Active status",
        value: `${allServices.length > 0 ? Math.round((activeAssignedCount / allServices.length) * 100) : 0}%`,
        note: "How much of the visible catalog is active for this provider.",
        tone: "violet",
      },
    ],
    services: mappedServices,
    warning,
  };
};
