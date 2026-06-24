import { getAdminWaitlistPageData } from "@/actions/admin";
import type { AdminWaitlistMetric, AdminWaitlistRow } from "@/types/admin";
import AdminWaitlistClient from "./client";

const fallbackMetrics: AdminWaitlistMetric[] = [
  { labelKey: "active", value: "326", change: "+18%" },
  { labelKey: "matched", value: "74", change: "+11%" },
  { labelKey: "conversion", value: "31%", change: "+4%" },
  { labelKey: "recovered", value: "$12.8k", change: "+$2.1k" },
];

const fallbackEntries: AdminWaitlistRow[] = [
  {
    id: "wait_301",
    guest: "Ahmad Khalil",
    business: "Mira Salon",
    service: "Haircut",
    preferredTime: "Today after 3:00 PM",
    status: "matched",
    value: "$45",
    age: "18 min",
  },
  {
    id: "wait_302",
    guest: "Nour Saleh",
    business: "Glow Med Spa",
    service: "Facial",
    preferredTime: "Tomorrow morning",
    status: "active",
    value: "$90",
    age: "1 hour",
  },
  {
    id: "wait_303",
    guest: "Sarah Chen",
    business: "Zen Wellness Spa",
    service: "Massage",
    preferredTime: "Friday evening",
    status: "expired",
    value: "$120",
    age: "2 days",
  },
];

export default async function AdminWaitlistPage() {
  const result = await getAdminWaitlistPageData();
  const metrics = result.success ? result.data.metrics : fallbackMetrics;
  const entries = result.success ? result.data.entries : fallbackEntries;

  return <AdminWaitlistClient entries={entries} metrics={metrics} />;
}

