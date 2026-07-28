import { demoProviderWorld } from "@/lib/demo/provider/seed";
import {
  formatDemoCurrency,
  formatDemoDate,
  formatDemoDateTime,
  formatDemoTime,
  sortBookingsByStart,
} from "@/lib/demo/shared/helpers";
import type { DemoProviderWorld } from "@/lib/demo/shared/types";

type LocaleArg = string;

const getSelectedBusiness = (world: DemoProviderWorld) =>
  world.businesses.find((business) => business.businessId === world.activeBusinessId) ??
  world.businesses[0];

const getStatusLabel = (status: string) =>
  status.replace("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

export function getProviderOverviewDemo(
  locale: LocaleArg = "en-US",
  world: DemoProviderWorld = demoProviderWorld,
) {
  const selectedBusiness = getSelectedBusiness(world);
  const bookings = sortBookingsByStart(world.bookings);
  const confirmed = bookings.filter((booking) => booking.status === "confirmed").length;
  const checkedIn = bookings.filter((booking) => booking.status === "checked_in").length;
  const totalRevenue = world.earnings.reduce((sum, item) => sum + item.revenue, 0);

  return {
    provider: world.provider,
    selectedBusiness: {
      ...selectedBusiness,
      name: selectedBusiness.businessName,
      location: "Brooklyn, NY",
    },
    businesses: world.businesses,
    stats: [
      {
        id: "appointments",
        label: "Today's appointments",
        value: String(bookings.length),
      },
      {
        id: "confirmed",
        label: "Confirmed upcoming",
        value: String(confirmed),
      },
      {
        id: "checkedIn",
        label: "Checked in",
        value: String(checkedIn),
      },
      {
        id: "waitlist",
        label: "Waitlist matches",
        value: String(world.waitlist.length),
      },
      {
        id: "earnings",
        label: "Weekly earnings",
        value: formatDemoCurrency(totalRevenue, selectedBusiness.currency, locale),
      },
      {
        id: "services",
        label: "Assigned services",
        value: String(world.services.filter((service) => service.enabled !== false).length),
      },
    ],
  };
}

export function getProviderScheduleDemo(
  locale: LocaleArg = "en-US",
  world: DemoProviderWorld = demoProviderWorld,
) {
  const selectedBusiness = getSelectedBusiness(world);
  const customerMap = new Map(world.customers.map((customer) => [customer.id, customer]));
  const serviceMap = new Map(world.services.map((service) => [service.id, service]));
  const bookings = sortBookingsByStart(world.bookings).map((booking) => ({
    id: booking.id,
    customerName: customerMap.get(booking.customerId)?.name ?? "Unknown guest",
    serviceName: serviceMap.get(booking.serviceId)?.name ?? "Unknown service",
    startsAt: booking.startAt,
    endsAt: booking.endAt,
    startLabel: formatDemoDateTime(booking.startAt, locale),
    timeRange: `${formatDemoTime(booking.startAt, locale)} - ${formatDemoTime(
      booking.endAt,
      locale,
    )}`,
    amount: booking.price,
    amountLabel: formatDemoCurrency(booking.price, selectedBusiness.currency, locale),
    status: booking.status,
    statusLabel: getStatusLabel(booking.status),
    source: booking.source,
  }));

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

export function getProviderWaitlistDemo(
  locale: LocaleArg = "en-US",
  world: DemoProviderWorld = demoProviderWorld,
) {
  const selectedBusiness = getSelectedBusiness(world);
  const customerMap = new Map(world.customers.map((customer) => [customer.id, customer]));
  const serviceMap = new Map(world.services.map((service) => [service.id, service]));
  const entries = world.waitlist.map((entry) => {
    const customer = customerMap.get(entry.customerId);
    const service = serviceMap.get(entry.serviceId);
    const fitScore = entry.priority === 1 ? 95 : entry.priority === 2 ? 82 : 74;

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
          : formatDemoCurrency(service?.price ?? 0, selectedBusiness.currency, locale),
    };
  });

  const ready = entries.filter((entry) => entry.status === "active").length;
  const converted = entries.filter((entry) => entry.status === "filled").length;
  const value = entries
    .filter((entry) => entry.status !== "filled")
    .reduce((sum, entry) => {
      const service = world.services.find((item) => item.name === entry.requestedServiceName);
      return sum + (service?.price ?? 0);
    }, 0);

  return {
    entries,
    summary: {
      ready,
      converted,
      value: formatDemoCurrency(value, selectedBusiness.currency, locale),
    },
  };
}

export function getProviderGuestsDemo(
  locale: LocaleArg = "en-US",
  world: DemoProviderWorld = demoProviderWorld,
) {
  const selectedBusiness = getSelectedBusiness(world);
  const guests = world.customers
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
        selectedBusiness.currency,
        locale,
      ),
      visitCount: customer.visits,
      preferredServiceName:
        customer.visits >= 7 ? "Haircut + Beard" : customer.visits >= 5 ? "Haircut" : "Skin Fade",
    }));

  return {
    guests,
    summary: {
      totalGuests: guests.length,
      repeatGuests: guests.filter((guest) => guest.visitCount >= 5).length,
      vipGuests: guests.filter((guest) => guest.lifetimeValue >= 500).length,
    },
  };
}

export function getProviderEarningsDemo(
  locale: LocaleArg = "en-US",
  world: DemoProviderWorld = demoProviderWorld,
) {
  const selectedBusiness = getSelectedBusiness(world);
  const totalRevenue = world.earnings.reduce((sum, item) => sum + item.revenue, 0);
  const totalBookings = world.earnings.reduce((sum, item) => sum + item.bookings, 0);
  const averageTicket = totalBookings > 0 ? totalRevenue / totalBookings : 0;

  return {
    series: world.earnings.map((bucket) => ({
      ...bucket,
      revenueLabel: formatDemoCurrency(bucket.revenue, selectedBusiness.currency, locale),
    })),
    summary: {
      totalRevenue: formatDemoCurrency(totalRevenue, selectedBusiness.currency, locale),
      averageTicket: formatDemoCurrency(
        averageTicket,
        selectedBusiness.currency,
        locale,
      ),
      totalBookings,
    },
  };
}

export function getProviderServicesDemo(
  locale: LocaleArg = "en-US",
  world: DemoProviderWorld = demoProviderWorld,
) {
  const selectedBusiness = getSelectedBusiness(world);
  const services = world.services.map((service, index) => ({
    ...service,
    enabled: service.enabled !== false,
    priceLabel: formatDemoCurrency(service.price, selectedBusiness.currency, locale),
    demandLabel:
      index === 0 ? "Top demand" : index === 1 ? "Best upsell" : "Reliable regular",
  }));

  const topTicket = services.slice().sort((left, right) => right.price - left.price)[0];

  return {
    services,
    summary: {
      assigned: services.filter((service) => service.enabled).length,
      topTicket,
    },
  };
}

export function getProviderAvailabilityDemo(
  world: DemoProviderWorld = demoProviderWorld,
) {
  const availability = world.availability.map((day) => ({
    day: day.day,
    enabled: day.enabled,
    startTime: day.start,
    endTime: day.end,
  }));

  return {
    availability,
    summary: {
      enabledDays: availability.filter((day) => day.enabled).length,
      consistencyScore: "Strong weekly coverage",
    },
  };
}

export function getProviderDemoPageData(
  locale: LocaleArg = "en-US",
  world: DemoProviderWorld = demoProviderWorld,
) {
  return {
    overview: getProviderOverviewDemo(locale, world),
    schedule: getProviderScheduleDemo(locale, world),
    waitlist: getProviderWaitlistDemo(locale, world),
    guests: getProviderGuestsDemo(locale, world),
    earnings: getProviderEarningsDemo(locale, world),
    services: getProviderServicesDemo(locale, world),
    availability: getProviderAvailabilityDemo(world),
  };
}
