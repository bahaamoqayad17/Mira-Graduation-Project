import { getAdminMessagingPageData } from "@/actions/admin";
import type {
  AdminMessagingMetric,
  AdminMessagingProvider,
  AdminMessagingUsage,
} from "@/types/admin";
import AdminMessagingClient from "./client";

const metrics: AdminMessagingMetric[] = [
  { labelKey: "sent", value: "64.2k", change: "+17%" },
  { labelKey: "delivered", value: "98.9%", change: "+0.3%" },
  { labelKey: "failed", value: "312", change: "-8%" },
  { labelKey: "cost", value: "$742", change: "+$54" },
];

const providers: AdminMessagingProvider[] = [
  { name: "Twilio", status: "healthy", volume: "42.1k", failureRate: "0.8%", cost: "$520" },
  { name: "Vonage", status: "degraded", volume: "18.6k", failureRate: "2.4%", cost: "$188" },
  { name: "Fallback SMS", status: "healthy", volume: "3.5k", failureRate: "0.6%", cost: "$34" },
];

const usage: AdminMessagingUsage[] = [
  { business: "Mira Salon", sent: "4,820", failed: "31", cost: "$54.20" },
  { business: "Elite Cuts Barbershop", sent: "3,940", failed: "18", cost: "$42.10" },
  { business: "Glow Med Spa", sent: "3,310", failed: "42", cost: "$38.80" },
];

export default async function AdminMessagingPage() {
  const result = await getAdminMessagingPageData();
  const data =
    "success" in result && result.success
      ? result.data
      : { metrics, providers, usage };

  return (
    <AdminMessagingClient
      metrics={data.metrics}
      providers={data.providers}
      usage={data.usage}
    />
  );
}

