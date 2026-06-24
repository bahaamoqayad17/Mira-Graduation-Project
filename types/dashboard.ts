export interface ApiDashboardOverview {
  stats: {
    todaysBookingsCount: number;
    activeConversationsCount: number;
    pendingConfirmationsCount: number;
    todaysRevenue: number;
    todaysBookingsDeltaVsYesterday?: number;
    todaysRevenueDeltaVsLastWeek?: number;
  };
  recentActivity: Array<{
    id: string;
    occurredAt: string;
    customer?: {
      id: string;
      name: string;
    };
    type: string;
    status: "success" | "pending" | "failed" | "info";
    label: string;
    entityType?: "booking" | "conversation" | "payment";
    entityId?: string;
  }>;
  upcomingToday: Array<{
    bookingId: string;
    customerName: string;
    serviceName: string;
    startAt: string;
    durationMins: number;
    providerName?: string;
    status?: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
    amount?: number;
  }>;
  weekSummary: {
    appointmentsThisWeek: number;
    messagesHandledThisWeek: number;
    aiResolutionRateThisWeek: number;
    revenueThisWeek: number;
  };
  generatedAt: string;
}
