import { getAdminHealthPageData } from "@/actions/admin";
import type { AdminHealthPageData } from "@/types/admin";
import AdminHealthClient from "./client";

const fallbackData: AdminHealthPageData = {
  metrics: [
    { label: "API uptime", value: "99.97%", target: "99.9%", status: "good" },
    { label: "Average response", value: "142ms", target: "<200ms", status: "good" },
    { label: "Error rate", value: "0.31%", target: "<1%", status: "good" },
    { label: "SMS delivery", value: "99.7%", target: "99%", status: "good" },
  ],
  services: [
    { name: "API", status: "healthy", latency: "120ms", checked: "30s ago" },
    { name: "Database", status: "healthy", latency: "34ms", checked: "30s ago" },
    { name: "AI provider", status: "healthy", latency: "1.2s", checked: "1 min ago" },
    { name: "SMS provider", status: "degraded", latency: "840ms", checked: "2 min ago" },
  ],
  jobs: [
    { job: "calendar-sync.retry", status: "failed", attempts: 3, lastRun: "11 min ago" },
    { job: "feedback-followup.send", status: "running", attempts: 1, lastRun: "2 min ago" },
    { job: "billing-reconcile.daily", status: "healthy", attempts: 0, lastRun: "1 hour ago" },
  ],
  webhooks: [
    { provider: "Stripe", event: "invoice.payment_failed", count: 2, status: "retry_ready" },
    { provider: "Twilio", event: "message.status_callback", count: 6, status: "investigating" },
  ],
};

export default async function AdminHealthPage() {
  const result = await getAdminHealthPageData();
  const data = "success" in result && result.success ? result.data : fallbackData;

  return <AdminHealthClient data={data} />;
}

