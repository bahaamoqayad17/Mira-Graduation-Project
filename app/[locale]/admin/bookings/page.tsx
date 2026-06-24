import { getAdminBookingsPageData } from "@/actions/admin";
import { parseAdminListQuery } from "@/lib/admin/data";
import type { AdminBooking, BookingMetric } from "@/types/admin";
import AdminBookingsClient from "./client";

const metrics: BookingMetric[] = [
  {
    labelKey: "total",
    value: "1,832",
    change: "+12.4%",
    icon: "calendar",
  },
  {
    labelKey: "successful",
    value: "1,700",
    change: "92.8%",
    icon: "check",
  },
  {
    labelKey: "failed",
    value: "74",
    change: "-3.1%",
    icon: "failed",
  },
  {
    labelKey: "conversion",
    value: "82%",
    change: "+4.2%",
    icon: "user",
  },
  {
    labelKey: "noShows",
    value: "16",
    change: "0.8%",
    icon: "warning",
  },
  {
    labelKey: "revenue",
    value: "$48.2k",
    change: "+$4.8k",
    icon: "revenue",
  },
];

const fallbackBookings: AdminBooking[] = [
  {
    id: "BK-1001",
    business: "Mira Salon",
    customer: "Ahmad Khalil",
    service: "Haircut",
    provider: "Lina",
    dateTime: "Today, 4:00 PM",
    status: "confirmed",
    source: "mira",
    amount: "$45",
    createdAt: "12 min ago",
  },
  {
    id: "BK-1002",
    business: "Elite Cuts Barbershop",
    customer: "Marcus Reed",
    service: "Beard trim",
    provider: "Omar",
    dateTime: "Today, 5:30 PM",
    status: "completed",
    source: "dashboard",
    amount: "$30",
    createdAt: "1 hour ago",
  },
  {
    id: "BK-1003",
    business: "Glow Med Spa",
    customer: "Nour Saleh",
    service: "Facial",
    provider: "Rana",
    dateTime: "Tomorrow, 11:00 AM",
    status: "failed",
    source: "mira",
    amount: "$90",
    createdAt: "2 hours ago",
    issue: "Provider availability changed during confirmation",
  },
  {
    id: "BK-1004",
    business: "Zen Wellness Spa",
    customer: "Sarah Chen",
    service: "Massage",
    provider: "Maya",
    dateTime: "Yesterday, 2:00 PM",
    status: "cancelled",
    source: "manual",
    amount: "$120",
    createdAt: "Yesterday",
  },
  {
    id: "BK-1005",
    business: "Fresh Fades Studio",
    customer: "David Kim",
    service: "Fade",
    provider: "Sam",
    dateTime: "Yesterday, 6:00 PM",
    status: "no_show",
    source: "mira",
    amount: "$40",
    createdAt: "Yesterday",
  },
];

interface AdminBookingsPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminBookingsPage({
  searchParams,
}: AdminBookingsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const result = await getAdminBookingsPageData(
    parseAdminListQuery(resolvedSearchParams),
  );
  const hasData = "success" in result && result.success;

  return (
    <AdminBookingsClient
      bookings={hasData ? result.data.bookings : fallbackBookings}
      metrics={hasData ? result.data.metrics : metrics}
    />
  );
}

