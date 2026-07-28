import { demoBusinessWorld } from "@/lib/demo/business/seed";
import {
  formatDemoCurrency,
  formatDemoDate,
  formatDemoDateTime,
  formatDemoTime,
  makeBusinessLookup,
  sortBookingsByStart,
} from "@/lib/demo/shared/helpers";
import type { DemoBusinessWorld } from "@/lib/demo/shared/types";

type LocaleArg = string;

const getSortedBookings = (world: DemoBusinessWorld) =>
  sortBookingsByStart(world.bookings);

const getStatusLabel = (status: string) =>
  status.replace("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

export function getBusinessOverviewDemo(
  locale: LocaleArg,
  world: DemoBusinessWorld = demoBusinessWorld,
) {
  const bookings = getSortedBookings(world);
  const confirmed = bookings.filter((booking) => booking.status === "confirmed");
  const checkedIn = bookings.filter((booking) => booking.status === "checked_in");
  const openThreads = world.conversations.filter(
    (conversation) => conversation.status !== "resolved",
  );
  const activeWaitlist = world.waitlist.filter((entry) => entry.status !== "filled");
  const totalRevenue = world.revenue.reduce((sum, item) => sum + item.revenue, 0);

  return {
    business: world.business,
    hero: {
      title: `${world.business.name} business demo`,
      headline:
        "A believable owner-side story with bookings, conversations, waitlist recovery, revenue visibility, and setup readiness.",
      description:
        "This mock business world is isolated from live auth and backend actions, but the surfaces are connected so the experience still feels like a working product.",
      weeklyFocus:
        "Use this shell to prove the business-side experience before wiring any live dashboard logic.",
    },
    stats: [
      {
        id: "bookings",
        label: "Confirmed bookings",
        value: String(confirmed.length),
      },
      {
        id: "floor",
        label: "In chair now",
        value: String(checkedIn.length),
      },
      {
        id: "threads",
        label: "Open conversations",
        value: String(openThreads.length),
      },
      {
        id: "revenue",
        label: "Weekly revenue",
        value: formatDemoCurrency(totalRevenue, world.business.currency, locale),
      },
      {
        id: "waitlist",
        label: "Waitlist opportunities",
        value: String(activeWaitlist.length),
      },
      {
        id: "customers",
        label: "Tracked customers",
        value: String(world.customers.length),
      },
    ],
  };
}

export function getBusinessBookingsDemo(
  locale: LocaleArg = "en-US",
  world: DemoBusinessWorld = demoBusinessWorld,
) {
  const lookup = makeBusinessLookup(world);
  const bookings = getSortedBookings(world).map((booking) => {
    const customer = lookup.getCustomer(booking.customerId);
    const provider = lookup.getProvider(booking.providerId);
    const service = lookup.getService(booking.serviceId);

    return {
      id: booking.id,
      customerName: customer?.name ?? "Unknown guest",
      providerName: provider?.name ?? "Unknown provider",
      serviceName: service?.name ?? "Unknown service",
      startsAt: booking.startAt,
      endsAt: booking.endAt,
      startLabel: formatDemoDateTime(booking.startAt, locale),
      timeRange: `${formatDemoTime(booking.startAt, locale)} - ${formatDemoTime(
        booking.endAt,
        locale,
      )}`,
      amount: booking.price,
      amountLabel: formatDemoCurrency(booking.price, world.business.currency, locale),
      status: booking.status,
      statusLabel: getStatusLabel(booking.status),
      source: booking.source,
    };
  });

  return {
    bookings,
    summary: {
      total: bookings.length,
      confirmed: bookings.filter((booking) => booking.status === "confirmed").length,
      holding: 0,
      completed: bookings.filter((booking) => booking.status === "completed").length,
      checkedIn: bookings.filter((booking) => booking.status === "checked_in").length,
    },
  };
}

export function getBusinessConversationsDemo(
  world: DemoBusinessWorld = demoBusinessWorld,
) {
  const lookup = makeBusinessLookup(world);
  const conversations = world.conversations
    .slice()
    .sort(
      (left, right) =>
        new Date(right.lastMessageAt).getTime() -
        new Date(left.lastMessageAt).getTime(),
    )
    .map((conversation) => ({
      id: conversation.id,
      customerName:
        lookup.getConversationCustomer(conversation)?.name ?? "Unknown guest",
      status: conversation.status,
      statusLabel: getStatusLabel(conversation.status),
      unreadCount: conversation.unreadCount,
      summary: conversation.summary,
      preview: conversation.lastMessagePreview,
      lastMessageAt: conversation.lastMessageAt,
    }));

  return {
    conversations,
    summary: {
      active: conversations.filter((conversation) => conversation.status === "open")
        .length,
      waiting: conversations.filter(
        (conversation) => conversation.status === "waiting",
      ).length,
      booked: 2,
      resolved: conversations.filter(
        (conversation) => conversation.status === "resolved",
      ).length,
    },
  };
}

export function getBusinessWaitlistDemo(
  locale: LocaleArg = "en-US",
  world: DemoBusinessWorld = demoBusinessWorld,
) {
  const lookup = makeBusinessLookup(world);
  const entries = world.waitlist.map((entry) => {
    const customer = lookup.getWaitlistCustomer(entry);
    const service = lookup.getWaitlistService(entry);
    const fitScore = entry.priority === 1 ? 94 : entry.priority === 2 ? 81 : 73;

    return {
      id: entry.id,
      customerName: customer?.name ?? "Unknown guest",
      requestedServiceName: service?.name ?? "Unknown service",
      preferredDateLabel: entry.preferredDateLabel,
      preferredWindow: entry.preferredWindow,
      status: entry.status,
      statusLabel: getStatusLabel(entry.status),
      fitScore,
      opportunityLabel:
        entry.status === "filled"
          ? "Recovered"
          : formatDemoCurrency(service?.price ?? 0, world.business.currency, locale),
    };
  });

  return {
    entries,
    summary: {
      readyNow: entries.filter((entry) => entry.status === "active").length,
      holding: entries.filter((entry) => entry.status === "matched").length,
      converted: entries.filter((entry) => entry.status === "filled").length,
    },
  };
}

export function getBusinessRevenueDemo(
  locale: LocaleArg = "en-US",
  world: DemoBusinessWorld = demoBusinessWorld,
) {
  const totalRevenue = world.revenue.reduce((sum, item) => sum + item.revenue, 0);
  const totalBookings = world.revenue.reduce((sum, item) => sum + item.bookings, 0);
  const averageTicket = totalBookings > 0 ? totalRevenue / totalBookings : 0;

  return {
    series: world.revenue.map((bucket) => ({
      ...bucket,
      revenueLabel: formatDemoCurrency(bucket.revenue, world.business.currency, locale),
    })),
    summary: {
      totalRevenue: formatDemoCurrency(totalRevenue, world.business.currency, locale),
      averageTicket: formatDemoCurrency(
        averageTicket,
        world.business.currency,
        locale,
      ),
      totalBookings,
    },
  };
}

export function getBusinessCustomersDemo(
  locale: LocaleArg = "en-US",
  world: DemoBusinessWorld = demoBusinessWorld,
) {
  const customers = world.customers
    .slice()
    .sort((left, right) => right.totalSpent - left.totalSpent)
    .map((customer) => ({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      lastVisitLabel: formatDemoDate(customer.lastVisitAt, locale),
      lifetimeValue: customer.totalSpent,
      lifetimeValueLabel: formatDemoCurrency(
        customer.totalSpent,
        world.business.currency,
        locale,
      ),
      visitCount: customer.visits,
      preferredServiceName:
        customer.visits >= 7 ? "Haircut + Beard" : customer.visits >= 5 ? "Haircut" : "Skin Fade",
    }));

  return {
    customers,
    summary: {
      totalGuests: customers.length,
      repeatGuests: customers.filter((customer) => customer.visitCount >= 5).length,
      vipGuests: customers.filter((customer) => customer.lifetimeValue >= 500).length,
    },
  };
}

export function getBusinessSettingsDemo(
  world: DemoBusinessWorld = demoBusinessWorld,
) {
  const completedTasks = Object.values(world.setupStatus).filter(Boolean).length;
  const setupTasks = [
    {
      id: "billing",
      label: "Billing",
      status: world.setupStatus.billing ? "complete" : "pending",
      note: "Store payment readiness and seat billing confirmation.",
    },
    {
      id: "availability",
      label: "Availability",
      status: world.setupStatus.availability ? "complete" : "pending",
      note: "Working hours, booking windows, and provider coverage.",
    },
    {
      id: "services",
      label: "Services",
      status: world.setupStatus.services ? "complete" : "pending",
      note: "Bookable service list and pricing setup.",
    },
    {
      id: "providers",
      label: "Providers",
      status: world.setupStatus.providers ? "complete" : "pending",
      note: "Team members assigned to customer-facing schedules.",
    },
    {
      id: "phone",
      label: "Phone channel",
      status: world.setupStatus.phoneNumber ? "complete" : "pending",
      note: "Business phone routing and live SMS readiness.",
    },
  ] as const;

  return {
    providerCount: world.providers.length,
    enabledServices: world.services.filter((service) => service.enabled !== false).length,
    averageResponseRate: "92%",
    setupScore: `${completedTasks}/${setupTasks.length}`,
    setupTasks,
  };
}

export function getBusinessDemoPageData(locale: LocaleArg = "en-US") {
  return {
    overview: getBusinessOverviewDemo(locale),
    bookings: getBusinessBookingsDemo(locale),
    conversations: getBusinessConversationsDemo(),
    waitlist: getBusinessWaitlistDemo(locale),
    revenue: getBusinessRevenueDemo(locale),
    customers: getBusinessCustomersDemo(locale),
    settings: getBusinessSettingsDemo(),
  };
}
