import { getAdminBusinessDetailPageData } from "@/actions/admin";
import type {
  AdminBusinessDetail,
  AdminBusinessUsageData,
  BusinessListItem,
  BusinessMetric,
} from "@/types/admin";
import AdminBusinessDetailClient from "./client";

type AdminBusinessDetailPageProps = {
  params: Promise<{
    businessId: string;
  }>;
};

export default async function AdminBusinessDetailPage({
  params,
}: AdminBusinessDetailPageProps) {
  const { businessId } = await params;

  const fallbackBusiness: AdminBusinessDetail = {
    id: businessId,
    name:
      businessId === "business_123" ? "Mira Salon" : "Elite Cuts Barbershop",
    status: "active",
    miraStatus: "active",
    plan: "Pro",
    mrr: "$99",
    owner: {
      name: "Sara Ali",
      email: "sara@example.com",
      phone: "+970599000000",
    },
    createdAt: "Jun 1, 2026",
    lastActivity: "12 min ago",
    healthScore: 91,
    risk: "low",
  };

  const fallbackMetrics: BusinessMetric[] = [
    {
      labelKey: "conversations",
      value: "3,420",
      change: "+14%",
      icon: "messages",
    },
    {
      labelKey: "bookings",
      value: "920",
      change: "+8%",
      icon: "bookings",
    },
    {
      labelKey: "resolution",
      value: "91%",
      change: "+3%",
      icon: "resolution",
    },
    {
      labelKey: "tickets",
      value: "2",
      change: "1 critical",
      icon: "tickets",
    },
  ];

  const fallbackUsage: AdminBusinessUsageData = {
    periodLabel: "Current period",
    bookingsThisMonth: "162",
    confirmedBookingsThisMonth: "160",
    conversationsThisMonth: "31",
    messagesThisMonth: "378",
    aiTokensThisMonth: "0",
    aiCostThisMonth: "$0",
    providerSeatCharge: "$100",
    usageRevenueEstimate: "$120",
    totalEstimatedMonthlyRevenue: "$220",
    aiResolutionRate: "0%",
  };

  const fallbackConversations: BusinessListItem[] = [
    {
      id: "conversation_882",
      title: "Booking request with Ahmad Khalil",
      subtitle: "Mira confirmed a haircut appointment for today at 4:00 PM.",
      status: "resolved",
      meta: "8 min ago",
    },
    {
      id: "conversation_650",
      title: "Reschedule request",
      subtitle: "Customer asked to move tomorrow's facial appointment.",
      status: "needs review",
      meta: "1 hour ago",
    },
  ];

  const fallbackBookings: BusinessListItem[] = [
    {
      id: "BK-1001",
      title: "Haircut - Ahmad Khalil",
      subtitle: "Lina - Today, 4:00 PM - Created by Mira",
      status: "confirmed",
      meta: "$45",
    },
    {
      id: "BK-1003",
      title: "Facial - Nour Saleh",
      subtitle: "Rana - Tomorrow, 11:00 AM - Provider conflict",
      status: "failed",
      meta: "$90",
    },
  ];

  const fallbackSupportTickets: BusinessListItem[] = [
    {
      id: "ticket_009",
      title: "Mira booked the wrong time",
      subtitle: "Linked to conversation_650 and booking BK-1003.",
      status: "high",
      meta: "28 min ago",
    },
  ];

  const fallbackAuditLogs: BusinessListItem[] = [
    {
      id: "audit_991",
      title: "Mira status checked",
      subtitle: "System verified AI settings and availability sync.",
      status: "system",
      meta: "12 min ago",
    },
    {
      id: "audit_990",
      title: "Plan renewed",
      subtitle: "Stripe subscription renewal succeeded.",
      status: "billing",
      meta: "Today",
    },
  ];

  const result = await getAdminBusinessDetailPageData(businessId);
  const hasData = "success" in result && result.success;
  const pageData = hasData ? result.data : null;
  const business = pageData?.business ?? fallbackBusiness;
  const metrics = pageData?.metrics ?? fallbackMetrics;
  const usage = pageData?.usage ?? fallbackUsage;
  const conversations = pageData?.conversations ?? fallbackConversations;
  const bookings = pageData?.bookings ?? fallbackBookings;
  const supportTickets = pageData?.supportTickets ?? fallbackSupportTickets;
  const auditLogs = pageData?.auditLogs ?? fallbackAuditLogs;

  return (
    <AdminBusinessDetailClient
      business={business}
      metrics={metrics}
      usage={usage}
      conversations={conversations}
      bookings={bookings}
      supportTickets={supportTickets}
      auditLogs={auditLogs}
    />
  );
}

