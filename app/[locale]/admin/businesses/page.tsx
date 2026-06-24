import { getAdminBusinessesPageData } from "@/actions/admin";
import { parseAdminListQuery } from "@/lib/admin/data";
import type { AdminBusinessRow } from "@/types/admin";
import AdminBusinessesClient from "./client";

const fallbackBusinesses: AdminBusinessRow[] = [
  {
    id: "business_1",
    name: "Elite Cuts Barbershop",
    owner: "Marcus Johnson",
    email: "marcus@elitecuts.com",
    phone: "+1 (555) 123-4567",
    status: "active",
    plan: "Pro",
    messagesThisMonth: 2340,
    bookingsThisMonth: 82,
    aiResolution: 94,
    healthScore: 91,
    risk: "low",
    revenue: "$450 / provider",
    joinedAt: "2024-08-15",
    lastActivity: "12 min ago",
    miraStatus: "active",
    atRiskReason: "Healthy usage and billing",
  },
  {
    id: "business_2",
    name: "Zen Wellness Spa",
    owner: "Sarah Chen",
    email: "sarah@zenwellness.com",
    phone: "+1 (555) 234-5678",
    status: "active",
    plan: "Enterprise",
    messagesThisMonth: 1890,
    bookingsThisMonth: 64,
    aiResolution: 92,
    healthScore: 88,
    risk: "low",
    revenue: "$750 / provider",
    joinedAt: "2024-09-02",
    lastActivity: "28 min ago",
    miraStatus: "active",
    atRiskReason: "Strong conversion and provider usage",
  },
  {
    id: "business_3",
    name: "Fresh Fades Studio",
    owner: "David Kim",
    email: "david@freshfades.com",
    phone: "+1 (555) 345-6789",
    status: "trial",
    plan: "Trial",
    messagesThisMonth: 567,
    bookingsThisMonth: 24,
    aiResolution: 86,
    healthScore: 72,
    risk: "medium",
    revenue: "$0",
    joinedAt: "2025-01-08",
    lastActivity: "45 min ago",
    miraStatus: "active",
    atRiskReason: "Trial ending in 3 days",
  },
  {
    id: "business_4",
    name: "Glow Med Spa",
    owner: "Emily Roberts",
    email: "emily@glowmedspa.com",
    phone: "+1 (555) 456-7890",
    status: "active",
    plan: "Pro",
    messagesThisMonth: 1234,
    bookingsThisMonth: 39,
    aiResolution: 78,
    healthScore: 68,
    risk: "medium",
    revenue: "$300 / provider",
    joinedAt: "2024-10-20",
    lastActivity: "1 hour ago",
    miraStatus: "paused",
    atRiskReason: "Billing friction and increased escalations",
  },
  {
    id: "business_5",
    name: "The Gentleman's Cut",
    owner: "James Wilson",
    email: "james@gentlemanscut.com",
    phone: "+1 (555) 567-8901",
    status: "churned",
    plan: "Pro",
    messagesThisMonth: 0,
    bookingsThisMonth: 0,
    aiResolution: 0,
    healthScore: 54,
    risk: "high",
    revenue: "$0",
    joinedAt: "2024-06-10",
    lastActivity: "14 days ago",
    miraStatus: "inactive",
    atRiskReason: "Churned after repeated failed payments",
  },
  {
    id: "business_6",
    name: "Serenity Hair Studio",
    owner: "Lisa Park",
    email: "lisa@serenityhair.com",
    phone: "+1 (555) 678-9012",
    status: "paused",
    plan: "Starter",
    messagesThisMonth: 890,
    bookingsThisMonth: 31,
    aiResolution: 90,
    healthScore: 84,
    risk: "low",
    revenue: "$150 / provider",
    joinedAt: "2024-11-05",
    lastActivity: "2 hours ago",
    miraStatus: "degraded",
    atRiskReason: "SMS provider degraded for this business",
  },
];

interface AdminBusinessesPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminBusinessesPage({
  searchParams,
}: AdminBusinessesPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const result = await getAdminBusinessesPageData(
    parseAdminListQuery(resolvedSearchParams),
  );
  const businesses =
    "success" in result && result.success
      ? result.data.businesses
      : fallbackBusinesses;

  return <AdminBusinessesClient initialBusinesses={businesses} />;
}

