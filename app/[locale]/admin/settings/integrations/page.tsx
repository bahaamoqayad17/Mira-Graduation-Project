import { getAdminSettingsIntegrationsPageData } from "@/actions/admin";
import type { AdminSettingsIntegrationsPageData } from "@/types/admin";
import AdminIntegrationsClient from "./client";

const fallbackData: AdminSettingsIntegrationsPageData = {
  integrations: [
    {
      id: "integration_stripe",
      name: "Stripe",
      status: "healthy",
      owner: "Billing",
      description: "Subscription billing, saved cards, invoices, and retries.",
      icon: "billing",
      risky: true,
    },
    {
      id: "integration_twilio",
      name: "Twilio",
      status: "degraded",
      owner: "Messaging",
      description: "Outbound and inbound SMS delivery.",
      icon: "messaging",
      risky: true,
    },
    {
      id: "integration_square",
      name: "Square",
      status: "unknown",
      owner: "Integrations",
      description: "Calendar and business operational sync.",
      icon: "calendar",
      risky: false,
    },
    {
      id: "integration_webhook_router",
      name: "Webhook Router",
      status: "healthy",
      owner: "Platform",
      description: "Central webhook intake and retry handling.",
      icon: "webhook",
      risky: true,
    },
  ],
};

export default async function AdminIntegrationsPage() {
  const result = await getAdminSettingsIntegrationsPageData();
  const data = result.success ? result.data : fallbackData;

  return <AdminIntegrationsClient integrations={data.integrations} />;
}

