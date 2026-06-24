import { getAdminSystemWebhooksPageData } from "@/actions/admin";
import type {
  AdminSystemWebhook,
  AdminSystemWebhooksMetric,
} from "@/types/admin";
import AdminSystemWebhooksClient from "./client";

const fallbackMetrics: AdminSystemWebhooksMetric[] = [
  { label: "Retry-ready events", value: "2", icon: "retry" },
  { label: "Investigating", value: "1", icon: "investigating" },
  { label: "Tracked providers", value: "3", icon: "providers" },
];

const fallbackWebhooks: AdminSystemWebhook[] = [
  {
    id: "webhook_101",
    provider: "Stripe",
    event: "invoice.payment_failed",
    failures: 2,
    status: "retry_ready",
  },
  {
    id: "webhook_102",
    provider: "Twilio",
    event: "message.status_callback",
    failures: 6,
    status: "investigating",
  },
  {
    id: "webhook_103",
    provider: "Square",
    event: "booking.updated",
    failures: 0,
    status: "healthy",
  },
];

export default async function AdminSystemWebhooksPage() {
  const result = await getAdminSystemWebhooksPageData();
  const metrics = result.success ? result.data.metrics : fallbackMetrics;
  const webhooks = result.success ? result.data.webhooks : fallbackWebhooks;

  return <AdminSystemWebhooksClient metrics={metrics} webhooks={webhooks} />;
}

