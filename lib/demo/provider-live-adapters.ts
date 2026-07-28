import type {
  ProviderAvailabilityPageData,
  ProviderBusinessOption,
  ProviderOverviewPageData,
  ProviderSchedulePageData,
  ProviderShellData,
  ProviderServicesPageData,
  ProviderWaitlistPageData,
  ProviderGuestsPageData,
} from "@/types/provider";
import {
  mapProviderAvailabilityPageData,
  mapProviderGuestsPageData,
  mapProviderSchedulePageData,
  mapProviderServicesPageData,
  mapProviderWaitlistPageData,
} from "@/lib/provider/live-mappers";
import type { DemoProviderWorld } from "@/lib/demo/shared/types";
import type { ProviderPageData } from "@/lib/provider/mock-data";
import {
  providerPerformanceHighlights,
  providerScheduleTemplates,
} from "@/lib/provider/mock-data";
import {
  DEMO_TODAY,
  formatDemoCurrency,
  formatDemoTime,
} from "@/lib/demo/shared/runtime";

export const getDemoProviderShellData = (
  world: DemoProviderWorld,
): ProviderShellData => {
  const businesses = world.businesses.map((business, index) => ({
    id: business.businessId,
    name: business.businessName,
    businessId: business.businessId,
    businessName: business.businessName,
    timezone: business.timezone,
    currency: business.currency,
    memberId: `${world.provider.id}-${index + 1}`,
    memberRole: "provider",
    providerDisplayName: world.provider.name,
    isBookableProvider: true,
    serviceCount: world.services.length,
    status: "active",
    upcomingBookingsCount: world.bookings.filter(
      (booking) =>
        booking.status === "confirmed" || booking.status === "checked_in",
    ).length,
    accentClass:
      index === 0
        ? "from-cyan-500/20 to-sky-500/10"
        : "from-violet-500/20 to-fuchsia-500/10",
    roleLabel: business.roleLabel,
    summaryLine: `${world.services.length} services assigned in demo mode`,
    headline:
      index === 0
        ? "Strong demand with open recovery opportunities."
        : "Guest-provider context using the same demo world.",
  }));

  const selectedBusiness =
    businesses.find((business) => business.id === world.activeBusinessId) ??
    businesses[0];

  return {
    profile: {
      id: world.provider.id,
      name: world.provider.name,
      email: "lucien.demo@mira.ai",
      mobileNumber: "+1 (917) 555-0199",
      initials: world.provider.name
        .split(" ")
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase(),
    },
    businesses,
    selectedBusinessId: selectedBusiness.id,
    selectedBusiness,
  };
};

const getDemoProviderBusinesses = (
  world: DemoProviderWorld,
): ProviderBusinessOption[] => getDemoProviderShellData(world).businesses;

export const getDemoProviderOverviewPageData = (
  world: DemoProviderWorld,
): ProviderOverviewPageData => {
  const shell = getDemoProviderShellData(world);
  const bookingsToday = world.bookings.filter((booking) =>
    booking.startAt.startsWith(DEMO_TODAY),
  );
  const currency = shell.selectedBusiness.currency;

  return {
    ...shell,
    overview: {
      business: {
        id: shell.selectedBusiness.businessId,
        name: shell.selectedBusiness.businessName,
        timezone: shell.selectedBusiness.timezone,
        currency,
      },
      provider: {
        memberId: shell.selectedBusiness.memberId,
        displayName: world.provider.name,
      },
      stats: {
        appointmentsToday: bookingsToday.length,
        completedRevenueToday: bookingsToday
          .filter((booking) => booking.status === "completed")
          .reduce((sum, booking) => sum + booking.price, 0),
        projectedRevenueToday: bookingsToday.reduce(
          (sum, booking) => sum + booking.price,
          0,
        ),
        openSlotsToday: 2,
        guestCount: world.customers.length,
        providerWaitlistCount: world.waitlist.filter(
          (item) => item.status === "matched",
        ).length,
        unassignedEligibleWaitlistCount: world.waitlist.filter(
          (item) => item.status === "active",
        ).length,
      },
      todayCalendar: {
        businessHours: {
          open: "09:00",
          close: "18:00",
          enabled: true,
        },
        providerAvailability: {
          startTime: "10:00",
          endTime: "18:00",
          breaks: [{ startTime: "13:00", endTime: "13:30" }],
        },
        bookings: bookingsToday.map((booking) => {
          const customer = world.customers.find(
            (item) => item.id === booking.customerId,
          );
          const service = world.services.find(
            (item) => item.id === booking.serviceId,
          );
          return {
            bookingId: booking.id,
            customerName: customer?.name ?? "Guest",
            serviceName: service?.name ?? "Service",
            status: booking.status,
            startAt: booking.startAt,
            endAt: booking.endAt,
            amount: booking.price,
          };
        }),
        openBlocks: [
          {
            startAt: "2026-07-22T15:00:00.000Z",
            endAt: "2026-07-22T16:00:00.000Z",
          },
          {
            startAt: "2026-07-22T17:15:00.000Z",
            endAt: "2026-07-22T18:00:00.000Z",
          },
        ],
        closedBlocks: [
          {
            startAt: "2026-07-22T13:00:00.000Z",
            endAt: "2026-07-22T13:30:00.000Z",
          },
        ],
      },
    },
  };
};

export const getDemoProviderWaitlistPageData = (
  world: DemoProviderWorld,
): ProviderWaitlistPageData => {
  const businesses = getDemoProviderBusinesses(world);
  const items = world.waitlist.map((entry, index) => {
    const customer = world.customers.find((item) => item.id === entry.customerId);
    const service = world.services.find((item) => item.id === entry.serviceId);

    return {
      id: entry.id,
      customer: {
        id: entry.customerId,
        name: customer?.name ?? "Guest",
        mobile_number: customer?.phone ?? null,
        email: null,
      },
      service: {
        id: entry.serviceId,
        name: service?.name ?? "Service",
        price: service?.price ?? 0,
        durationMins: service?.durationMinutes ?? 45,
      },
      provider: {
        id: entry.preferredProviderId ?? null,
        name:
          entry.preferredProviderId === world.provider.id
            ? world.provider.name
            : null,
      },
      assignmentScope:
        entry.preferredProviderId === world.provider.id
          ? "assigned"
          : "eligible_unassigned",
      preferredDate:
        index === 0 ? "2026-07-22T00:00:00.000Z" : "2026-07-23T00:00:00.000Z",
      preferredTimeRanges: [entry.preferredWindow],
      note: `${entry.preferredDateLabel} - ${entry.preferredWindow}`,
      order: index + 1,
      status:
        entry.status === "matched"
          ? "holding"
          : entry.status === "filled"
            ? "converted"
            : "waiting",
      createdAt:
        index === 0 ? "2026-07-22T09:15:00.000Z" : "2026-07-21T16:40:00.000Z",
    };
  });

  return mapProviderWaitlistPageData({
    businesses,
    currentBusinessId: world.activeBusinessId,
    summary: {
      stats: {
        assignedWaiting: items.filter((item) => item.assignmentScope === "assigned")
          .length,
        eligibleUnassigned: items.filter(
          (item) => item.assignmentScope === "eligible_unassigned",
        ).length,
        todayQueue: items.length,
        expectedRevenue: items.reduce((sum, item) => sum + item.service.price, 0),
      },
    },
    items,
    pagination: {
      page: 1,
      limit: items.length || 10,
      total: items.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
    warning: "Demo data mode. Waitlist updates stay local to the demo session.",
  });
};

export const getDemoProviderAvailabilityPageData = (
  world: DemoProviderWorld,
): ProviderAvailabilityPageData => {
  const businesses = getDemoProviderBusinesses(world);
  const providerAvailability = [
    { day: 0, enabled: false, open: "09:00", close: "17:00", breaks: [] },
    {
      day: 1,
      enabled: true,
      open: "10:00",
      close: "18:00",
      breaks: [{ label: "Lunch", start: "13:00", end: "13:30" }],
    },
    {
      day: 2,
      enabled: true,
      open: "10:00",
      close: "18:00",
      breaks: [{ label: "Lunch", start: "13:00", end: "13:30" }],
    },
    {
      day: 3,
      enabled: true,
      open: "11:00",
      close: "19:00",
      breaks: [{ label: "Lunch", start: "14:00", end: "14:30" }],
    },
    {
      day: 4,
      enabled: true,
      open: "10:00",
      close: "18:00",
      breaks: [{ label: "Lunch", start: "13:00", end: "13:30" }],
    },
    {
      day: 5,
      enabled: true,
      open: "10:00",
      close: "19:00",
      breaks: [{ label: "Lunch", start: "13:30", end: "14:00" }],
    },
    {
      day: 6,
      enabled: true,
      open: "09:00",
      close: "16:00",
      breaks: [{ label: "Reset", start: "12:00", end: "12:30" }],
    },
  ];

  return mapProviderAvailabilityPageData({
    businesses,
    currentBusinessId: world.activeBusinessId,
    availability: {
      businessHours: providerAvailability.map((day) => ({
        ...day,
        enabled: day.day !== 0,
        open: "09:00",
        close: day.day === 6 ? "17:00" : "18:00",
      })),
      providerAvailability,
    },
    warning:
      "Demo data mode. Availability changes save to the local demo session only.",
  });
};

export const getDemoProviderGuestsPageData = (
  world: DemoProviderWorld,
): ProviderGuestsPageData => {
  const businesses = getDemoProviderBusinesses(world);
  const guests = world.customers.map((customer) => ({
    id: customer.id,
    name: customer.name,
    email: null,
    mobile_number: customer.phone,
    totalBookings: world.bookings.filter(
      (booking) => booking.customerId === customer.id,
    ).length,
    completedBookings: world.bookings.filter(
      (booking) =>
        booking.customerId === customer.id && booking.status === "completed",
    ).length,
    cancelledBookings: 0,
    actualRevenueGenerated: customer.totalSpent,
    expectedRevenueGenerated: customer.totalSpent + 65,
    lastBookingAt: customer.lastVisitAt,
    lastConversationAt: customer.lastVisitAt,
  }));

  return mapProviderGuestsPageData({
    businesses,
    currentBusinessId: world.activeBusinessId,
    summary: {
      stats: {
        totalGuests: guests.length,
        repeatGuests: guests.filter((guest) => (guest.totalBookings ?? 0) > 1)
          .length,
        likelyReturning: guests.filter((guest) => (guest.totalBookings ?? 0) >= 1)
          .length,
        lifetimeValue: guests.reduce(
          (sum, guest) => sum + (guest.actualRevenueGenerated ?? 0),
          0,
        ),
      },
    },
    guests,
    pagination: {
      page: 1,
      limit: guests.length || 10,
      total: guests.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
    warning:
      "Demo data mode. Guest intelligence is coming from local session data.",
  });
};

export const getDemoProviderServicesPageData = (
  world: DemoProviderWorld,
): ProviderServicesPageData => {
  const businesses = getDemoProviderBusinesses(world);
  const assignedServices = world.services.filter(
    (service) => service.enabled !== false,
  );

  return mapProviderServicesPageData({
    businesses,
    currentBusinessId: world.activeBusinessId,
    services: {
      assignedServices: assignedServices.map((service) => ({
        id: service.id,
        name: service.name,
        durationMinutes: service.durationMinutes,
        price: service.price,
        enabled: true,
        isAssigned: true,
        demandLabel: "Top provider demand",
      })),
      allBusinessServices: world.services.map((service) => ({
        id: service.id,
        name: service.name,
        durationMinutes: service.durationMinutes,
        price: service.price,
        enabled: service.enabled !== false,
        isAssigned: service.enabled !== false,
        demandLabel: service.price >= 75 ? "Premium demand" : "Steady demand",
      })),
      stats: {
        assignedCount: assignedServices.length,
        activeAssignedCount: assignedServices.length,
        topDemandServiceName: assignedServices[0]?.name ?? null,
        highestTicketAmount: Math.max(...world.services.map((service) => service.price)),
      },
    },
    warning:
      "Demo data mode. Service assignment changes update only the demo session.",
  });
};

export const getDemoProviderEarningsPageData = (
  world: DemoProviderWorld,
): ProviderPageData => {
  const shell = getDemoProviderShellData(world);
  const selectedBusiness = shell.selectedBusiness;

  return {
    profile: {
      id: world.provider.id,
      name: world.provider.name,
      email: "lucien.demo@mira.ai",
      mobileNumber: "+1 (917) 555-0199",
      title: world.provider.roleLabel,
      bio: `${world.provider.specialties.join(", ")} specialist operating in demo mode.`,
      initials: shell.profile.initials,
    },
    businesses: shell.businesses.map((business, index) => ({
      id: business.businessId,
      name: business.businessName,
      location: index === 0 ? "New York" : "Brooklyn",
      roleLabel: business.roleLabel || "Provider",
      accentClass: business.accentClass || "from-cyan-500/20 to-sky-500/10",
      twilioNumber: "+1 (917) 555-0100",
      todayOccupancy: `${Math.min(99, 68 + index * 9)}%`,
      todayRevenue: formatDemoCurrency(
        world.bookings.reduce((sum, booking) => sum + booking.price, 0),
      ),
      monthlyRevenue: formatDemoCurrency(
        world.earnings.reduce((sum, item) => sum + item.revenue, 0) * 4,
      ),
      pendingPayout: formatDemoCurrency(
        world.earnings.reduce((sum, item) => sum + item.revenue, 0) * 0.32,
      ),
      responseRate: `${96 - index}%`,
      assignedServices: world.services.map((service) => service.name),
      headline:
        business.headline ||
        "Demo earnings visibility using the real provider page.",
      weeklyFocus: "Protect recovered openings and rebook premium services.",
    })),
    selectedBusinessId: shell.selectedBusinessId,
    selectedBusiness: {
      id: selectedBusiness.businessId,
      name: selectedBusiness.businessName,
      location: "New York",
      roleLabel: selectedBusiness.roleLabel || "Provider",
      accentClass:
        selectedBusiness.accentClass || "from-cyan-500/20 to-sky-500/10",
      twilioNumber: "+1 (917) 555-0100",
      todayOccupancy: "84%",
      todayRevenue: formatDemoCurrency(
        world.bookings
          .filter((booking) => booking.startAt.startsWith(DEMO_TODAY))
          .reduce((sum, booking) => sum + booking.price, 0),
      ),
      monthlyRevenue: formatDemoCurrency(
        world.earnings.reduce((sum, item) => sum + item.revenue, 0) * 4,
      ),
      pendingPayout: formatDemoCurrency(
        world.earnings.reduce((sum, item) => sum + item.revenue, 0) * 0.32,
      ),
      responseRate: "97%",
      assignedServices: world.services.map((service) => service.name),
      headline: "Demo earnings view mapped onto the real provider earnings page.",
      weeklyFocus: "Use recovered time to protect provider revenue.",
    },
    bookings: world.bookings.map((booking) => {
      const customer = world.customers.find((item) => item.id === booking.customerId);
      const service = world.services.find((item) => item.id === booking.serviceId);
      return {
        id: booking.id,
        customer: customer?.name ?? "Guest",
        service: service?.name ?? "Service",
        time: formatDemoTime(booking.startAt),
        duration: `${service?.durationMinutes ?? 45} min`,
        status:
          booking.status === "checked_in"
            ? "in_progress"
            : booking.status === "cancelled"
              ? "holding"
              : booking.status,
        amount: formatDemoCurrency(booking.price),
        checkedInAt: booking.status === "checked_in" ? booking.startAt : null,
        checkedOutAt: booking.status === "completed" ? booking.endAt : null,
      };
    }),
    conversations: [],
    customers: [],
    services: world.services.map((service) => ({
      id: service.id,
      name: service.name,
      duration: `${service.durationMinutes} min`,
      price: formatDemoCurrency(service.price),
      demand: service.price >= 75 ? "Premium demand" : "Steady demand",
      enabled: service.enabled !== false,
    })),
    notifications: [],
    waitlist: [],
    schedule: providerScheduleTemplates,
    performanceHighlights: providerPerformanceHighlights,
  };
};

export const getDemoProviderSchedulePageData = (
  world: DemoProviderWorld,
): ProviderSchedulePageData => {
  const shell = getDemoProviderShellData(world);
  const selectedBusiness = shell.selectedBusiness;
  const todayOverview = getDemoProviderOverviewPageData(world).overview;

  const bookings = world.bookings.map((booking) => {
    const customer = world.customers.find((item) => item.id === booking.customerId);
    const service = world.services.find((item) => item.id === booking.serviceId);
    return {
      id: booking.id,
      customer: {
        id: booking.customerId,
        name: customer?.name ?? "Guest",
        mobile_number: customer?.phone ?? null,
        email: null,
      },
      service: {
        id: booking.serviceId,
        name: service?.name ?? "Service",
        durationMins: service?.durationMinutes ?? 45,
      },
      status: booking.status === "checked_in" ? "in_progress" : booking.status,
      paymentStatus: "paid",
      amount: booking.price,
      currency: selectedBusiness.currency,
      source: booking.source,
      startAt: booking.startAt,
      endAt: booking.endAt,
      checkedInAt: booking.status === "checked_in" ? booking.startAt : null,
      checkedOutAt: booking.status === "completed" ? booking.endAt : null,
      notes: null,
    };
  });

  const summaryDays = Array.from(
    new Map(
      bookings.map((booking) => {
        const key = booking.startAt.slice(0, 10);
        return [key, null];
      }),
    ).keys(),
  ).map((date) => {
    const dayBookings = bookings.filter((booking) => booking.startAt.startsWith(date));
    return {
      date,
      confirmedCount: dayBookings.filter(
        (booking) => booking.status === "confirmed" || booking.status === "in_progress",
      ).length,
      completedCount: dayBookings.filter((booking) => booking.status === "completed")
        .length,
      expectedRevenue: dayBookings.reduce((sum, booking) => sum + booking.amount, 0),
    };
  });

  return mapProviderSchedulePageData({
    businesses: shell.businesses,
    overview: todayOverview,
    summary: {
      stats: {
        completed: bookings.filter((booking) => booking.status === "completed").length,
        confirmedUpcoming: bookings.filter(
          (booking) =>
            booking.status === "confirmed" || booking.status === "in_progress",
        ).length,
        cancelled: 0,
        waitlist: world.waitlist.length,
      },
      revenue: {
        completed: bookings
          .filter((booking) => booking.status === "completed")
          .reduce((sum, booking) => sum + booking.amount, 0),
        projected: bookings.reduce((sum, booking) => sum + booking.amount, 0),
      },
      days: summaryDays,
    },
    bookings,
    warning: "Demo data mode. Actions update local demo state only.",
  });
};

export const getDemoProviderScheduleTimelineUpdate = (
  data: ProviderSchedulePageData,
  bookingId: string,
  nextStatus: "in_progress" | "completed",
): ProviderSchedulePageData["timeline"][number] | null => {
  const booking = data.timeline.find((item) => item.id === bookingId);
  if (!booking) return null;

  return {
    ...booking,
    status: nextStatus,
    checkedInAt:
      nextStatus === "in_progress" ? booking.startAt : booking.checkedInAt,
    checkedOutAt: nextStatus === "completed" ? booking.endAt : booking.checkedOutAt,
  };
};
