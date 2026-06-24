import { getAdminBookingDetailPageData } from "@/actions/admin";
import type { AdminBookingDetail } from "@/types/admin";
import AdminBookingDetailClient from "./client";

type AdminBookingDetailPageProps = {
  params: Promise<{
    bookingId: string;
  }>;
};

export default async function AdminBookingDetailPage({
  params,
}: AdminBookingDetailPageProps) {
  const { bookingId } = await params;

  const fallbackBooking: AdminBookingDetail = {
    id: bookingId,
    business: "Mira Salon",
    customer: "Ahmad Khalil",
    provider: "Lina",
    service: "Haircut",
    dateTime: "Today, 4:00 PM",
    status: "confirmed",
    source: "mira",
    amount: "$45",
    paymentStatus: "unpaid",
    createdAt: "Jun 17, 2026, 10:03 AM",
    relatedConversation: "conversation_882",
    relatedTicket: "ticket_009",
    timeline: [
      {
        id: "event_001",
        title: "Customer asked for a booking",
        description: "Ahmad requested a haircut today around 4:00 PM.",
        time: "10:00 AM",
        source: "mira",
      },
      {
        id: "event_002",
        title: "Availability checked",
        description: "Mira found an available slot with Lina.",
        time: "10:01 AM",
        source: "system",
      },
      {
        id: "event_003",
        title: "Booking created",
        description: "Booking was confirmed and attached to the conversation.",
        time: "10:03 AM",
        source: "mira",
      },
      {
        id: "event_004",
        title: "Business notified",
        description: "The booking appeared in the business dashboard.",
        time: "10:04 AM",
        source: "business",
      },
    ],
  };

  const result = await getAdminBookingDetailPageData(bookingId);
  const hasData = "success" in result && result.success;

  return (
    <AdminBookingDetailClient
      booking={hasData ? result.data.booking : fallbackBooking}
    />
  );
}

