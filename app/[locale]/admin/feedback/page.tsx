import { getAdminFeedbackPageData } from "@/actions/admin";
import type { AdminFeedbackItem, AdminFeedbackMetric } from "@/types/admin";
import AdminFeedbackClient from "./client";

const fallbackMetrics: AdminFeedbackMetric[] = [
  {
    labelKey: "total",
    value: "428",
    change: "+36",
    icon: "total",
  },
  {
    labelKey: "positive",
    value: "81%",
    change: "+4%",
    icon: "positive",
  },
  {
    labelKey: "negative",
    value: "7%",
    change: "-2%",
    icon: "negative",
  },
  {
    labelKey: "wouldUseAgain",
    value: "88%",
    change: "+5%",
    icon: "wouldUseAgain",
  },
  {
    labelKey: "confusing",
    value: "23",
    change: "-6",
    icon: "confusing",
  },
  {
    labelKey: "satisfaction",
    value: "4.4/5",
    change: "+0.2",
    icon: "satisfaction",
  },
];

const fallbackFeedback: AdminFeedbackItem[] = [
  {
    id: "CF-1001",
    type: "customer",
    business: "Mira Salon",
    person: "Ahmad Khalil",
    source: "Mira follow-up",
    sentiment: "positive",
    rating: "5/5",
    wouldUseAgain: "Yes",
    summary: "Booking was fast and the confirmation was clear.",
    submittedAt: "12 min ago",
  },
  {
    id: "CF-1002",
    type: "customer",
    business: "Glow Med Spa",
    person: "Nour Saleh",
    source: "QR code",
    sentiment: "negative",
    rating: "2/5",
    wouldUseAgain: "Maybe",
    summary: "Mira suggested a time that was no longer available.",
    submittedAt: "1 hour ago",
  },
  {
    id: "PF-2001",
    type: "provider",
    business: "Elite Cuts Barbershop",
    person: "Omar Haddad",
    source: "Provider form",
    sentiment: "positive",
    rating: "4/5",
    wouldUseAgain: "Yes",
    summary: "Mira saves time, but provider selection could be clearer.",
    submittedAt: "2 hours ago",
  },
  {
    id: "PF-2002",
    type: "provider",
    business: "Zen Wellness Spa",
    person: "Maya Flores",
    source: "Provider form",
    sentiment: "neutral",
    rating: "3/5",
    wouldUseAgain: "Mostly",
    summary: "Good for simple bookings. Complex packages need improvement.",
    submittedAt: "Yesterday",
  },
  {
    id: "AF-3001",
    type: "ai",
    business: "Fresh Fades Studio",
    person: "Internal review",
    source: "Conversation review",
    sentiment: "negative",
    rating: "Needs review",
    wouldUseAgain: "N/A",
    summary: "Mira repeated the same fallback twice after tool failure.",
    submittedAt: "Yesterday",
  },
  {
    id: "AF-3002",
    type: "ai",
    business: "Mira Salon",
    person: "Support review",
    source: "Ticket link",
    sentiment: "positive",
    rating: "Resolved",
    wouldUseAgain: "N/A",
    summary: "Arabic tone was natural and booking context was preserved.",
    submittedAt: "2 days ago",
  },
];

export default async function AdminFeedbackPage() {
  const result = await getAdminFeedbackPageData();
  const metrics = result.success ? result.data.metrics : fallbackMetrics;
  const feedback = result.success ? result.data.feedback : fallbackFeedback;

  return <AdminFeedbackClient metrics={metrics} feedback={feedback} />;
}

