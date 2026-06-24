import { getAdminSupportDetailPageData } from "@/actions/admin";
import type { AdminSupportTicketDetail } from "@/types/admin";
import AdminSupportDetailClient from "./client";

type AdminSupportDetailPageProps = {
  params: Promise<{
    ticketId: string;
  }>;
};

export default async function AdminSupportDetailPage({
  params,
}: AdminSupportDetailPageProps) {
  const { ticketId } = await params;

  const fallbackTicket: AdminSupportTicketDetail = {
    id: ticketId,
    title: "Mira booked the wrong time",
    business: "Mira Salon",
    reporter: "Sara Ali",
    customer: "Ahmad Khalil",
    status: "open",
    severity: "high",
    issueType: "wrong_time",
    createdAt: "Jun 17, 2026, 10:00 AM",
    updatedAt: "28 min ago",
    linkedConversation: "conversation_882",
    linkedBooking: "BK-1001",
    attachments: ["conversation-screenshot.png", "booking-details.pdf"],
    messages: [
      {
        id: "msg_001",
        sender: "business",
        author: "Sara Ali",
        body: "Mira confirmed a haircut for 4:00 PM, but the customer asked for 5:00 PM in Arabic. Can you review the conversation?",
        time: "10:00 AM",
      },
      {
        id: "msg_002",
        sender: "system",
        author: "System",
        body: "Linked conversation conversation_882 and booking BK-1001.",
        time: "10:01 AM",
      },
      {
        id: "msg_003",
        sender: "support",
        author: "Platform Support",
        body: "We are reviewing the message parsing and booking tool call. This looks like a time extraction issue.",
        time: "10:14 AM",
      },
    ],
  };

  const result = await getAdminSupportDetailPageData(ticketId);
  const ticket =
    "success" in result && result.success ? result.data.ticket : fallbackTicket;

  return <AdminSupportDetailClient ticket={ticket} />;
}

