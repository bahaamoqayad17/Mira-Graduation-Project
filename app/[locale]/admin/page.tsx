import { getAdminOverviewPageData } from "@/actions/admin";
import type { AdminOverviewPageData } from "@/types/admin";
import AdminOverviewClient from "./client";

const fallbackData: AdminOverviewPageData = {
  stats: [
    { key: "totalBusinesses", value: "247", change: "+12", trend: "up" },
    { key: "activeSms", value: "8,432", change: "+18%", trend: "up" },
    { key: "aiResolution", value: "94.2%", change: "+1.2%", trend: "up" },
    { key: "mrr", value: "$24,453", change: "+$2,100", trend: "up" },
    { key: "bookings", value: "1,832", change: "+12%", trend: "up" },
    { key: "aiCost", value: "$96.42", change: "+$12.80", trend: "up" },
  ],
  alerts: [
    { type: "error", message: "High latency detected in SMS gateway", time: "5 min ago" },
    {
      type: "warning",
      message: "3 failed payment attempts for Acme Barbershop",
      time: "23 min ago",
    },
    {
      type: "warning",
      message: "AI escalation rate above threshold (8.2%)",
      time: "1 hour ago",
    },
  ],
  recentBusinesses: [
    { name: "Elite Cuts Barbershop", status: "active", plan: "Pro", smsToday: 156, revenue: "$99" },
    { name: "Zen Wellness Spa", status: "active", plan: "Pro", smsToday: 89, revenue: "$99" },
    { name: "Fresh Fades Studio", status: "trial", plan: "Trial", smsToday: 234, revenue: "$0" },
    { name: "Glow Med Spa", status: "active", plan: "Pro", smsToday: 67, revenue: "$99" },
    { name: "The Gentleman's Cut", status: "paused", plan: "Pro", smsToday: 0, revenue: "$99" },
  ],
  systemMetrics: [
    { name: "API latency", value: "142ms", status: "good" },
    { name: "SMS delivery", value: "99.7%", status: "good" },
    { name: "AI response", value: "1.2s", status: "good" },
    { name: "Error rate", value: "0.3%", status: "good" },
  ],
  miraHealth: [
    { labelKey: "aiCost", value: "$96.42", detail: "+15%" },
    { labelKey: "toolFailures", value: "2.1%", detail: "-0.4%" },
    { labelKey: "fallback", value: "31", detail: "-9%" },
    { labelKey: "languageMix", value: "3", detail: "EN / AR / ES" },
  ],
  failedPayments: [
    { business: "Acme Barbershop", amount: "$99", attempts: 3, time: "23 min ago" },
    { business: "Glow Med Spa", amount: "$149", attempts: 2, time: "1 hour ago" },
    { business: "Urban Cuts", amount: "$99", attempts: 1, time: "3 hours ago" },
  ],
  riskBusinesses: [
    { business: "The Gentleman's Cut", score: 54, issueKey: "openTicket" },
    { business: "Glow Med Spa", score: 68, issueKey: "failedBooking" },
    { business: "Fresh Fades Studio", score: 72, issueKey: "trialEnding" },
  ],
  integrationHealth: [
    { nameKey: "api", status: "healthy" },
    { nameKey: "database", status: "healthy" },
    { nameKey: "mira", status: "healthy" },
    { nameKey: "sms", status: "degraded" },
    { nameKey: "billing", status: "healthy" },
    { nameKey: "square", status: "unknown" },
  ],
};

export default async function AdminOverviewPage() {
  const result = await getAdminOverviewPageData();
  const data = "success" in result && result.success ? result.data : fallbackData;

  return <AdminOverviewClient {...data} />;
}

