import type {
  DemoBooking,
  DemoBusinessWorld,
  DemoConversation,
  DemoCustomer,
  DemoProvider,
  DemoService,
  DemoWaitlistEntry,
} from "@/lib/demo/shared/types";

export const formatDemoCurrency = (
  amount: number,
  currency = "USD",
  locale = "en-US",
) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);

export const formatDemoDateTime = (value: string, locale = "en-US") =>
  new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));

export const formatDemoDate = (value: string, locale = "en-US") =>
  new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  }).format(new Date(value));

export const formatDemoTime = (value: string, locale = "en-US") =>
  new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));

export const sortBookingsByStart = <T extends DemoBooking>(bookings: T[]) =>
  bookings
    .slice()
    .sort(
      (left, right) =>
        new Date(left.startAt).getTime() - new Date(right.startAt).getTime(),
    );

export const makeBusinessLookup = (world: DemoBusinessWorld) => {
  const providerMap = new Map<string, DemoProvider>(
    world.providers.map((provider) => [provider.id, provider]),
  );
  const customerMap = new Map<string, DemoCustomer>(
    world.customers.map((customer) => [customer.id, customer]),
  );
  const serviceMap = new Map<string, DemoService>(
    world.services.map((service) => [service.id, service]),
  );

  const getProvider = (providerId: string) => providerMap.get(providerId);
  const getCustomer = (customerId: string) => customerMap.get(customerId);
  const getService = (serviceId: string) => serviceMap.get(serviceId);

  return {
    getProvider,
    getCustomer,
    getService,
    getConversationCustomer: (conversation: DemoConversation) =>
      customerMap.get(conversation.customerId),
    getWaitlistCustomer: (entry: DemoWaitlistEntry) =>
      customerMap.get(entry.customerId),
    getWaitlistService: (entry: DemoWaitlistEntry) => serviceMap.get(entry.serviceId),
  };
};
