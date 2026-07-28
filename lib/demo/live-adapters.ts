import type { ApiProfileUser } from "@/types/auth";
import type { ApiBusiness, ApiBusinessBillingSummary } from "@/types/business";
import type { ApiBooking } from "@/types/booking";
import type { ApiAvailability } from "@/types/availability";
import type { ApiConversation, ApiMessage } from "@/types/conversation";
import type { ApiCustomer } from "@/types/customer";
import type { ApiDashboardOverview } from "@/types/dashboard";
import type { ApiPaymentsResponse } from "@/types/payment";
import type { ApiService } from "@/types/service";
import type { ApiTeamMember } from "@/types/team-member";
import type { ApiWaitlistEntry } from "@/types/waitlist";
import type { DemoBusinessWorld } from "@/lib/demo/shared/types";
import {
  DEMO_NOW,
  DEMO_TODAY,
  DEMO_YESTERDAY,
  formatDemoDate,
} from "@/lib/demo/shared/runtime";
export * from "@/lib/demo/provider-live-adapters";

export const getDemoDashboardUser = (): ApiProfileUser => ({
  _id: "demo-owner",
  name: "Lucien Faber",
  email: "lucien.demo@mira.ai",
  mobile_number: "+1 (917) 555-0199",
  role: "owner",
  status: "active",
});

export const getDemoDashboardBusiness = (
  world: DemoBusinessWorld,
): ApiBusiness => ({
  _id: world.business.id,
  owner: {
    _id: "demo-owner",
    email: "lucien.demo@mira.ai",
    name: "Lucien Faber",
  },
  name: world.business.name,
  email: "studio@mira.demo",
  mobile_number: "+1 (917) 555-0100",
  description:
    "Premium barbering and grooming with a strong client retention loop powered by MIRA demo flows.",
  address: {
    street: "128 Atlantic Ave",
    city: world.business.city,
    state: "NY",
    zip: "11201",
    country: "USA",
  },
  timezone: world.business.timezone,
  currency: world.business.currency,
  business_type: "Barbershop",
  status: "active",
  isActive: true,
  twilio: {
    mobileNumber: "+1 (917) 555-0100",
  },
  calendar_provider: "native",
  createdAt: "2026-01-10T12:00:00.000Z",
  updatedAt: DEMO_NOW,
});

export const getDemoDashboardBillingSummary = (
  world: DemoBusinessWorld,
): ApiBusinessBillingSummary => {
  const completedBookings = world.bookings.filter(
    (booking) => booking.status === "completed",
  ).length;
  const confirmedBookings = world.bookings.filter(
    (booking) => booking.status === "confirmed" || booking.status === "checked_in",
  ).length;

  return {
    plan: {
      code: "pro",
      name: "Pro",
      currency: world.business.currency,
      baseAmountCents: 9900,
      usageAmountCents: 150,
      providerSeatAmountCents: 2900,
      confirmedBookingUsageAmountCents: 150,
    },
    currentPeriod: {
      startsAt: "2026-07-01T00:00:00.000Z",
      endsAt: "2026-07-31T23:59:59.999Z",
      confirmedBookings,
      completedBookings,
      billableProvidersCount: world.providers.length,
      providerSeatAmountCents: 2900 * world.providers.length,
      usageAmountCents: confirmedBookings * 150,
      estimatedTotalCents:
        9900 + world.providers.length * 2900 + confirmedBookings * 150,
    },
    paymentMethod: {
      brand: "visa",
      last4: "4242",
      expMonth: 12,
      expYear: 2028,
    },
    billingStatus: "active",
    nextBillingAt: "2026-08-01T12:00:00.000Z",
  };
};

export const getDemoDashboardOverview = (
  world: DemoBusinessWorld,
): ApiDashboardOverview => {
  const todaysBookings = world.bookings.filter((booking) =>
    booking.startAt.startsWith(DEMO_TODAY),
  );
  const upcomingToday = todaysBookings
    .filter(
      (booking) =>
        booking.status === "confirmed" || booking.status === "checked_in",
    )
    .map((booking) => {
      const customer = world.customers.find((item) => item.id === booking.customerId);
      const provider = world.providers.find((item) => item.id === booking.providerId);
      const service = world.services.find((item) => item.id === booking.serviceId);

      return {
        bookingId: booking.id,
        customerName: customer?.name ?? "Guest",
        serviceName: service?.name ?? "Service",
        startAt: booking.startAt,
        durationMins: service?.durationMinutes ?? 45,
        providerName: provider?.name,
        status: booking.status === "checked_in" ? "confirmed" : booking.status,
        amount: booking.price,
      } as ApiDashboardOverview["upcomingToday"][number];
    });

  const recentActivity = world.conversations
    .slice()
    .sort(
      (left, right) =>
        new Date(right.lastMessageAt).getTime() -
        new Date(left.lastMessageAt).getTime(),
    )
    .map((conversation) => {
      const customer = world.customers.find((item) => item.id === conversation.customerId);
      return {
        id: conversation.id,
        occurredAt: conversation.lastMessageAt,
        customer: customer ? { id: customer.id, name: customer.name } : undefined,
        type: conversation.status === "resolved" ? "booking" : "conversation",
        status:
          conversation.status === "resolved"
            ? "success"
            : conversation.status === "waiting"
              ? "pending"
              : "info",
        label: conversation.summary,
        entityType: "conversation",
        entityId: conversation.id,
      } as ApiDashboardOverview["recentActivity"][number];
    });

  const weekRevenue = world.revenue.reduce((sum, item) => sum + item.revenue, 0);
  const weekBookings = world.revenue.reduce((sum, item) => sum + item.bookings, 0);
  const todaysRevenue = todaysBookings.reduce((sum, item) => sum + item.price, 0);

  return {
    stats: {
      todaysBookingsCount: todaysBookings.length,
      activeConversationsCount: world.conversations.filter(
        (item) => item.status !== "resolved",
      ).length,
      pendingConfirmationsCount: world.waitlist.filter(
        (item) => item.status === "active" || item.status === "matched",
      ).length,
      todaysRevenue,
      todaysBookingsDeltaVsYesterday: 0.12,
      todaysRevenueDeltaVsLastWeek: 0.18,
    },
    recentActivity,
    upcomingToday,
    weekSummary: {
      appointmentsThisWeek: weekBookings,
      messagesHandledThisWeek: world.conversations.length * 4,
      aiResolutionRateThisWeek: 0.74,
      revenueThisWeek: weekRevenue,
    },
    generatedAt: DEMO_NOW,
  };
};

const buildDemoCustomerBookings = (
  world: DemoBusinessWorld,
  customerId: string,
): ApiCustomer["bookings"] =>
  world.bookings
    .filter((booking) => booking.customerId === customerId)
    .map((booking) => {
      const service = world.services.find((item) => item.id === booking.serviceId);
      return {
        service: service ? { name: service.name } : undefined,
        date: booking.startAt,
        amount: booking.price,
      };
    });

export const getDemoBusinessCustomers = (
  world: DemoBusinessWorld,
): ApiCustomer[] =>
  world.customers.map((customer) => ({
    _id: customer.id,
    business: {
      _id: world.business.id,
      name: world.business.name,
    },
    name: customer.name,
    mobile_number: customer.phone,
    email: `${customer.name.toLowerCase().replace(/\s+/g, ".")}@demo.mira`,
    vip: customer.totalSpent >= 700,
    tags:
      customer.totalSpent >= 700
        ? ["VIP", "High value"]
        : customer.visits >= 5
          ? ["Repeat guest"]
          : [],
    preferences:
      customer.visits >= 7
        ? ["Haircut + Beard", "Morning appointments"]
        : customer.visits >= 5
          ? ["Haircut", "Afternoon appointments"]
          : ["Skin Fade"],
    stripe: {
      customerId: `cus_${customer.id}`,
      defaultPaymentMethodId: "pm_demo_visa",
      brand: "visa",
      last4: "4242",
    },
    totalAmountSpent: customer.totalSpent,
    lastVisit: customer.lastVisitAt,
    totalVisits: customer.visits,
    bookings: buildDemoCustomerBookings(world, customer.id),
    createdAt: DEMO_YESTERDAY,
    updatedAt: DEMO_NOW,
  }));

export const getDemoBusinessServices = (
  world: DemoBusinessWorld,
): ApiService[] =>
  world.services.map((service) => ({
    _id: service.id,
    business: {
      _id: world.business.id,
      name: world.business.name,
    },
    name: service.name,
    description: `${service.name} demo service`,
    durationMins: service.durationMinutes,
    price: service.price,
    currency: world.business.currency,
    isActive: service.enabled !== false,
    bookingsCount: world.bookings.filter((booking) => booking.serviceId === service.id).length,
    createdAt: DEMO_YESTERDAY,
    updatedAt: DEMO_NOW,
  }));

export const getDemoBusinessTeamMembers = (
  world: DemoBusinessWorld,
): ApiTeamMember[] =>
  world.providers.map((provider, index) => ({
    _id: provider.id,
    user: {
      _id: provider.id,
      name: provider.name,
      email: `${provider.name.toLowerCase().replace(/\s+/g, ".")}@demo.mira`,
      mobile_number: `+1 (917) 555-01${(10 + index).toString().padStart(2, "0")}`,
    },
    role: provider.roleLabel,
    status: "active",
    business: world.business.id,
    isBookableProvider: true,
    providerDisplayName: provider.name,
    serviceIds: world.services.map((service) => service.id),
    bookingPriority: index + 1,
    totalBookings: world.bookings.filter((booking) => booking.providerId === provider.id).length,
    totalRevenue: world.bookings
      .filter((booking) => booking.providerId === provider.id)
      .reduce((sum, booking) => sum + booking.price, 0),
  }));

export const getDemoBusinessBookings = (
  world: DemoBusinessWorld,
): ApiBooking[] =>
  world.bookings.map((booking) => {
    const customer = world.customers.find((item) => item.id === booking.customerId);
    const service = world.services.find((item) => item.id === booking.serviceId);
    const provider = world.providers.find((item) => item.id === booking.providerId);

    return {
      _id: booking.id,
      business: {
        _id: world.business.id,
        name: world.business.name,
      },
      customer: customer
        ? {
            _id: customer.id,
            name: customer.name,
            mobile_number: customer.phone,
            email: `${customer.name.toLowerCase().replace(/\s+/g, ".")}@demo.mira`,
          }
        : null,
      service: service
        ? {
            _id: service.id,
            name: service.name,
            durationMins: service.durationMinutes,
            price: service.price,
          }
        : null,
      provider: provider
        ? {
            _id: provider.id,
            name: provider.name,
            email: `${provider.name.toLowerCase().replace(/\s+/g, ".")}@demo.mira`,
          }
        : undefined,
      startAt: booking.startAt,
      endAt: booking.endAt,
      durationMins: service?.durationMinutes ?? 45,
      status:
        booking.status === "checked_in"
          ? "in_progress"
          : booking.status,
      source:
        booking.source === "manual"
          ? "dashboard"
          : booking.source === "waitlist"
            ? "ai"
            : booking.source,
      amount: booking.price,
      currency: world.business.currency,
      paymentStatus: booking.status === "completed" ? "paid" : "unpaid",
      checkedInAt: booking.status === "checked_in" || booking.status === "completed"
        ? booking.startAt
        : null,
      checkedOutAt: booking.status === "completed" ? booking.endAt : null,
      createdAt: DEMO_YESTERDAY,
      updatedAt: DEMO_NOW,
    };
  });

export const getDemoBusinessAvailability = (
  world: DemoBusinessWorld,
): ApiAvailability => ({
  business: world.business.id,
  weekly: [
    { day: 0, enabled: false, open: "09:00", close: "17:00", breaks: [] },
    { day: 1, enabled: true, open: "09:00", close: "18:00", breaks: [{ label: "Lunch", start: "13:00", end: "13:30" }] },
    { day: 2, enabled: true, open: "09:00", close: "18:00", breaks: [{ label: "Lunch", start: "13:00", end: "13:30" }] },
    { day: 3, enabled: true, open: "09:00", close: "18:30", breaks: [{ label: "Lunch", start: "13:00", end: "13:30" }] },
    { day: 4, enabled: true, open: "09:00", close: "18:30", breaks: [{ label: "Lunch", start: "13:00", end: "13:30" }] },
    { day: 5, enabled: true, open: "09:00", close: "19:00", breaks: [{ label: "Lunch", start: "13:00", end: "13:30" }] },
    { day: 6, enabled: true, open: "10:00", close: "17:00", breaks: [] },
  ],
});

const buildDemoMessages = (
  conversationId: string,
  preview: string,
): ApiMessage[] => {
  const threads: Record<string, ApiMessage[]> = {
    "conv-1": [
      {
        _id: `${conversationId}-message-1`,
        conversation: conversationId,
        direction: "inbound",
        sender: { kind: "customer", label: "Alex Warren" },
        content: "Hey, if anything opens tomorrow morning, can you move me over?",
        createdAt: "2026-07-22T12:58:00.000Z",
        updatedAt: "2026-07-22T12:58:00.000Z",
      },
      {
        _id: `${conversationId}-message-2`,
        conversation: conversationId,
        direction: "outbound",
        sender: { kind: "ai", label: "MIRA" },
        content:
          "Absolutely. I can watch for a morning opening and message you right away if one becomes available.",
        createdAt: "2026-07-22T12:58:20.000Z",
        updatedAt: "2026-07-22T12:58:20.000Z",
      },
      {
        _id: `${conversationId}-message-3`,
        conversation: conversationId,
        direction: "outbound",
        sender: { kind: "ai", label: "MIRA" },
        content: "There is an 11:15 AM opening now. Want me to hold it for you?",
        createdAt: "2026-07-22T13:40:00.000Z",
        updatedAt: "2026-07-22T13:40:00.000Z",
      },
      {
        _id: `${conversationId}-message-4`,
        conversation: conversationId,
        direction: "inbound",
        sender: { kind: "customer", label: "Alex Warren" },
        content: "11:15 works if it's still open.",
        createdAt: "2026-07-22T13:42:00.000Z",
        updatedAt: "2026-07-22T13:42:00.000Z",
      },
    ],
    "conv-2": [
      {
        _id: `${conversationId}-message-1`,
        conversation: conversationId,
        direction: "outbound",
        sender: { kind: "ai", label: "MIRA" },
        content:
          "You're confirmed for your color refresh tomorrow at 1:00 PM. If you'd like, I can also leave a note for the add-on consultation.",
        createdAt: "2026-07-22T12:01:00.000Z",
        updatedAt: "2026-07-22T12:01:00.000Z",
      },
      {
        _id: `${conversationId}-message-2`,
        conversation: conversationId,
        direction: "inbound",
        sender: { kind: "customer", label: "Sophia Kim" },
        content: "Perfect, and yes please add the consultation note.",
        createdAt: "2026-07-22T12:06:00.000Z",
        updatedAt: "2026-07-22T12:06:00.000Z",
      },
      {
        _id: `${conversationId}-message-3`,
        conversation: conversationId,
        direction: "outbound",
        sender: { kind: "ai", label: "MIRA" },
        content: "Done. You're all set for 1:00 PM tomorrow.",
        createdAt: "2026-07-22T12:08:00.000Z",
        updatedAt: "2026-07-22T12:08:00.000Z",
      },
      {
        _id: `${conversationId}-message-4`,
        conversation: conversationId,
        direction: "inbound",
        sender: { kind: "customer", label: "Sophia Kim" },
        content: "Perfect, see you at 1.",
        createdAt: "2026-07-22T12:10:00.000Z",
        updatedAt: "2026-07-22T12:10:00.000Z",
      },
    ],
    "conv-3": [
      {
        _id: `${conversationId}-message-1`,
        conversation: conversationId,
        direction: "outbound",
        sender: { kind: "ai", label: "MIRA" },
        content: "A 4:00 PM opening just became available today. Want me to grab it for you?",
        createdAt: "2026-07-21T15:45:00.000Z",
        updatedAt: "2026-07-21T15:45:00.000Z",
      },
      {
        _id: `${conversationId}-message-2`,
        conversation: conversationId,
        direction: "inbound",
        sender: { kind: "customer", label: "David Grant" },
        content: "Yes, book me in.",
        createdAt: "2026-07-21T15:49:00.000Z",
        updatedAt: "2026-07-21T15:49:00.000Z",
      },
      {
        _id: `${conversationId}-message-3`,
        conversation: conversationId,
        direction: "outbound",
        sender: { kind: "ai", label: "MIRA" },
        content: "You're confirmed for 4:00 PM today. See you soon.",
        createdAt: "2026-07-21T15:51:00.000Z",
        updatedAt: "2026-07-21T15:51:00.000Z",
      },
      {
        _id: `${conversationId}-message-4`,
        conversation: conversationId,
        direction: "inbound",
        sender: { kind: "customer", label: "David Grant" },
        content: "Booked me in. Thanks.",
        createdAt: "2026-07-21T15:55:00.000Z",
        updatedAt: "2026-07-21T15:55:00.000Z",
      },
    ],
  };

  return (
    threads[conversationId] ?? [
      {
        _id: `${conversationId}-message-1`,
        conversation: conversationId,
        direction: "inbound",
        sender: { kind: "customer", label: "Guest" },
        content: preview,
        createdAt: DEMO_NOW,
        updatedAt: DEMO_NOW,
      },
    ]
  );
};

export const getDemoBusinessConversations = (
  world: DemoBusinessWorld,
): ApiConversation[] =>
  world.conversations.map((conversation) => {
    const customer = world.customers.find((item) => item.id === conversation.customerId);
    return {
      _id: conversation.id,
      business: {
        _id: world.business.id,
        name: world.business.name,
      },
      customer: {
        _id: customer?.id ?? conversation.customerId,
        name: customer?.name ?? "Guest",
        mobile_number: customer?.phone ?? "",
        email: customer
          ? `${customer.name.toLowerCase().replace(/\s+/g, ".")}@demo.mira`
          : undefined,
      },
      channel: "sms",
      status: conversation.status,
      lastMessageAt: conversation.lastMessageAt,
      lastMessagePreview: conversation.lastMessagePreview,
      disable_ai_agent: conversation.status === "resolved",
      createdAt: DEMO_YESTERDAY,
      updatedAt: DEMO_NOW,
      messages: buildDemoMessages(conversation.id, conversation.lastMessagePreview),
      completedBookingFlows: conversation.status === "resolved" ? 1 : 0,
    };
  });

export const getDemoBusinessWaitlistEntries = (
  world: DemoBusinessWorld,
): ApiWaitlistEntry[] =>
  world.waitlist.map((entry, index) => {
    const customer = world.customers.find((item) => item.id === entry.customerId);
    const service = world.services.find((item) => item.id === entry.serviceId);
    const provider = entry.preferredProviderId
      ? world.providers.find((item) => item.id === entry.preferredProviderId)
      : null;

    return {
      _id: entry.id,
      business: world.business.id,
      customer: {
        _id: customer?.id ?? entry.customerId,
        name: customer?.name ?? "Guest",
        mobile_number: customer?.phone ?? "",
        email: customer
          ? `${customer.name.toLowerCase().replace(/\s+/g, ".")}@demo.mira`
          : undefined,
      },
      service: {
        _id: service?.id ?? entry.serviceId,
        name: service?.name ?? "Service",
        price: service?.price ?? 0,
        durationMins: service?.durationMinutes ?? 45,
      },
      provider: provider
        ? {
            _id: provider.id,
            name: provider.name,
            email: `${provider.name.toLowerCase().replace(/\s+/g, ".")}@demo.mira`,
          }
        : null,
      preferredDate: entry.preferredDateLabel === "Today" ? DEMO_TODAY : "2026-07-24",
      preferredTimeRanges: [entry.preferredWindow],
      note: `${entry.preferredDateLabel} - ${entry.preferredWindow}`,
      order: index + 1,
      status:
        entry.status === "active"
          ? "waiting"
          : entry.status === "matched"
            ? "notified"
            : "booked",
      createdAt: DEMO_NOW,
      updatedAt: DEMO_NOW,
    };
  });

export const getDemoBusinessPayments = (
  world: DemoBusinessWorld,
): ApiPaymentsResponse => {
  const payments = world.bookings.map((booking, index) => {
    const customer = world.customers.find((item) => item.id === booking.customerId);
    const service = world.services.find((item) => item.id === booking.serviceId);

    return {
      _id: `pay-${booking.id}`,
      business: {
        _id: world.business.id,
        name: world.business.name,
      },
      booking: {
        _id: booking.id,
        service: {
          _id: service?.id ?? booking.serviceId,
          name: service?.name ?? "Service",
        },
        customer: {
          _id: customer?.id ?? booking.customerId,
          name: customer?.name ?? "Guest",
        },
        amount: booking.price,
        status: booking.status === "checked_in" ? "in_progress" : booking.status,
        type: "service",
        method: "Visa •••• 4242",
        date: booking.startAt,
      },
      customer: {
        _id: customer?.id ?? booking.customerId,
        name: customer?.name ?? "Guest",
      },
      amount: booking.price,
      status:
        booking.status === "completed"
          ? "completed"
          : booking.status === "cancelled"
            ? "failed"
            : "pending",
      type: "payment",
      method: index % 2 === 0 ? "Visa •••• 4242" : "Apple Pay",
      date: booking.startAt,
    };
  });

  const payouts = world.revenue.slice(-3).map((bucket, index) => ({
    _id: `payout-${index + 1}`,
    business: {
      _id: world.business.id,
      name: world.business.name,
    },
    amount: Math.round(bucket.revenue * 0.82),
    status: index === 2 ? "scheduled" : "completed",
    date: `2026-07-${20 + index}T12:00:00.000Z`,
  }));

  return {
    payments,
    payouts,
    totalPayments: payments.reduce((sum, payment) => sum + payment.amount, 0),
    totalPayouts: payouts.reduce((sum, payout) => sum + payout.amount, 0),
  };
};

export const getDemoRecentDates = () => ({
  now: DEMO_NOW,
  today: DEMO_TODAY,
  formatDate: formatDemoDate,
});
