import { getAdminGuestsPageData } from "@/actions/admin";
import type { AdminGuestMetric, AdminGuestRow } from "@/types/admin";
import AdminGuestsClient from "./client";

const fallbackMetrics: AdminGuestMetric[] = [
  { labelKey: "total", value: "18.4k", change: "+21%" },
  { labelKey: "returning", value: "42%", change: "+6%" },
  { labelKey: "bookings", value: "3,920", change: "+14%" },
  { labelKey: "feedback", value: "1,206", change: "+11%" },
];

const fallbackGuests: AdminGuestRow[] = [
  {
    id: "guest_201",
    name: "Ahmad Khalil",
    phone: "+970599000000",
    email: "ahmad@example.com",
    lastBusiness: "Mira Salon",
    bookings: 8,
    spend: "$360",
    sentiment: "positive",
    lastSeen: "12 min ago",
  },
  {
    id: "guest_202",
    name: "Nour Saleh",
    phone: "+970598111111",
    email: "nour@example.com",
    lastBusiness: "Glow Med Spa",
    bookings: 3,
    spend: "$270",
    sentiment: "neutral",
    lastSeen: "2 hours ago",
  },
  {
    id: "guest_203",
    name: "Marcus Reed",
    phone: "+15555550102",
    email: "marcus@example.com",
    lastBusiness: "Elite Cuts Barbershop",
    bookings: 11,
    spend: "$420",
    sentiment: "positive",
    lastSeen: "Yesterday",
  },
  {
    id: "guest_204",
    name: "Sarah Chen",
    phone: "+15555550103",
    email: "sarah@example.com",
    lastBusiness: "Zen Wellness Spa",
    bookings: 2,
    spend: "$180",
    sentiment: "at_risk",
    lastSeen: "5 days ago",
  },
];

export default async function AdminGuestsPage() {
  const result = await getAdminGuestsPageData();
  const guests = result.success ? result.data.guests : fallbackGuests;
  const metrics = result.success ? result.data.metrics : fallbackMetrics;

  return <AdminGuestsClient guests={guests} metrics={metrics} />;
}

