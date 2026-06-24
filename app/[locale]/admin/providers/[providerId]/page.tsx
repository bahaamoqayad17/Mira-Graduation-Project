import { getAdminProviderDetailPageData } from "@/actions/admin";
import type {
  AdminProviderDetail,
  AdminProviderTimelineItem,
} from "@/types/admin";
import AdminProviderDetailClient from "./client";

type AdminProviderDetailPageProps = {
  params: Promise<{
    providerId: string;
  }>;
};

export default async function AdminProviderDetailPage({
  params,
}: AdminProviderDetailPageProps) {
  const { providerId } = await params;

  const fallbackProvider: AdminProviderDetail = {
    id: providerId,
    name: providerId === "provider_102" ? "Omar Saleh" : "Lina Haddad",
    business: providerId === "provider_102" ? "Elite Cuts Barbershop" : "Mira Salon",
    status: "active",
    services: ["Haircut", "Color", "Blowout"],
    bookingsThisMonth: 82,
    totalBookings: 154,
    completedBookings: 0,
    cancelledBookings: 1,
    noShowBookings: 0,
    repeatCustomers: 11,
    rating: "4.9",
    utilization: "86%",
    revenue: "$0",
    expectedRevenue: "$10,245",
    nextAvailable: "Today, 4:30 PM",
    lastBooking: "Jun 6, 2026, 8:00 PM",
  };

  const fallbackTimeline: AdminProviderTimelineItem[] = [
    {
      title: "Completed haircut appointment",
      description: "Ahmad Khalil - created by MIRA",
      meta: "Today, 4:00 PM",
      status: "completed",
    },
    {
      title: "Availability updated",
      description: "Lunch break added from 1:00 PM to 1:30 PM",
      meta: "Today, 10:12 AM",
      status: "availability",
    },
    {
      title: "Customer feedback received",
      description: "Rated 5 stars after color service",
      meta: "Yesterday",
      status: "feedback",
    },
  ];

  const result = await getAdminProviderDetailPageData(providerId);
  const provider = result.success ? result.data.provider : fallbackProvider;
  const timeline = result.success ? result.data.timeline : fallbackTimeline;

  return <AdminProviderDetailClient provider={provider} timeline={timeline} />;
}

