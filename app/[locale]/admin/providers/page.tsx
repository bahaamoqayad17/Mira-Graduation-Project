import { getAdminProvidersPageData } from "@/actions/admin";
import type { AdminProviderMetric, AdminProviderRow } from "@/types/admin";
import AdminProvidersClient from "./client";

const fallbackMetrics: AdminProviderMetric[] = [
  { labelKey: "total", value: "184", change: "+12" },
  { labelKey: "active", value: "156", change: "84.8%" },
  { labelKey: "bookings", value: "1,274", change: "+9%" },
  { labelKey: "rating", value: "4.8", change: "+0.2" },
];

const fallbackProviders: AdminProviderRow[] = [
  {
    id: "provider_101",
    name: "Lina Haddad",
    business: "Mira Salon",
    services: ["Haircut", "Color", "Blowout"],
    status: "active",
    bookings: 82,
    rating: "4.9",
    utilization: "86%",
    nextAvailable: "Today, 4:30 PM",
  },
  {
    id: "provider_102",
    name: "Omar Saleh",
    business: "Elite Cuts Barbershop",
    services: ["Fade", "Beard trim"],
    status: "active",
    bookings: 74,
    rating: "4.8",
    utilization: "78%",
    nextAvailable: "Tomorrow, 10:00 AM",
  },
  {
    id: "provider_103",
    name: "Rana Nasser",
    business: "Glow Med Spa",
    services: ["Facial", "Peel"],
    status: "time_off",
    bookings: 41,
    rating: "4.7",
    utilization: "61%",
    nextAvailable: "Friday, 1:00 PM",
  },
  {
    id: "provider_104",
    name: "Maya Chen",
    business: "Zen Wellness Spa",
    services: ["Massage", "Aromatherapy"],
    status: "inactive",
    bookings: 16,
    rating: "4.5",
    utilization: "28%",
    nextAvailable: "Not available",
  },
];

export default async function AdminProvidersPage() {
  const result = await getAdminProvidersPageData();
  const metrics = result.success ? result.data.metrics : fallbackMetrics;
  const providers = result.success ? result.data.providers : fallbackProviders;

  console.log({ result });

  return <AdminProvidersClient metrics={metrics} providers={providers} />;
}
