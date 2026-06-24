import { getAdminGuestDetailPageData } from "@/actions/admin";
import type { AdminGuestDetail, AdminGuestTimelineItem } from "@/types/admin";
import AdminGuestDetailClient from "./client";

type AdminGuestDetailPageProps = {
  params: Promise<{
    customerId: string;
  }>;
};

export default async function AdminGuestDetailPage({
  params,
}: AdminGuestDetailPageProps) {
  const { customerId } = await params;

  const fallbackGuest: AdminGuestDetail = {
    id: customerId,
    name: customerId === "guest_202" ? "Nour Saleh" : "Ahmad Khalil",
    phone: "+970599000000",
    email: "guest@example.com",
    sentiment: "positive",
    bookings: 8,
    spend: "$360",
    businesses: ["Mira Salon", "Glow Med Spa"],
    preferences: ["Prefers afternoon appointments", "Likes SMS confirmations"],
    conversations: 14,
  };

  const fallbackTimeline: AdminGuestTimelineItem[] = [
    {
      title: "Booking confirmed",
      description: "Haircut at Mira Salon with Lina.",
      type: "booking",
      meta: "Today, 4:00 PM",
    },
    {
      title: "Conversation resolved by MIRA",
      description: "Asked for available times and confirmed appointment.",
      type: "conversation",
      meta: "12 min ago",
    },
    {
      title: "Feedback submitted",
      description: "Great experience and would use MIRA again.",
      type: "feedback",
      meta: "Last week",
    },
  ];

  const result = await getAdminGuestDetailPageData(customerId);
  const guest = result.success ? result.data.guest : fallbackGuest;
  const timeline = result.success ? result.data.timeline : fallbackTimeline;

  return <AdminGuestDetailClient guest={guest} timeline={timeline} />;
}

