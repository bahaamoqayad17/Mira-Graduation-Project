import { getAdminConversationDetailPageData } from "@/actions/admin";
import type { AdminConversationDetail } from "@/types/admin";
import AdminConversationDetailClient from "./client";

type AdminConversationDetailPageProps = {
  params: Promise<{
    conversationId: string;
  }>;
};

export default async function AdminConversationDetailPage({
  params,
}: AdminConversationDetailPageProps) {
  const { conversationId } = await params;

  const fallbackConversation: AdminConversationDetail = {
    id: conversationId,
    business: "Mira Salon",
    customer: "Ahmad Khalil",
    phone: "+970599000000",
    channel: "SMS",
    status: "resolved",
    intent: "book_appointment",
    aiResolved: true,
    escalated: false,
    createdAt: "Jun 17, 2026, 10:00 AM",
    lastActivity: "8 min ago",
    booking: {
      id: "BK-1001",
      service: "Haircut",
      time: "Today, 4:00 PM",
      status: "confirmed",
    },
    supportTicket: {
      id: "ticket_009",
      title: "Mira booked the wrong time",
      severity: "high",
    },
    ai: {
      totalCost: "$0.0123",
      totalTokens: "2,400",
      modelCalls: 3,
      toolCalls: 2,
      models: ["openai/gpt-4.1-mini"],
      fallbackUsed: false,
      averageResponseTime: "1.2s",
    },
    messages: [
      {
        id: "msg_001",
        sender: "customer",
        body: "Hi, can I book a haircut today around 4?",
        time: "10:00 AM",
      },
      {
        id: "msg_002",
        sender: "mira",
        body: "Absolutely. I found an opening today at 4:00 PM with Lina. Would you like me to confirm it?",
        time: "10:01 AM",
        aiCost: "$0.0032",
        toolCalls: ["customer.lookup", "booking.availability"],
      },
      {
        id: "msg_003",
        sender: "customer",
        body: "Yes please.",
        time: "10:02 AM",
      },
      {
        id: "msg_004",
        sender: "mira",
        body: "You're confirmed for a haircut today at 4:00 PM with Lina. See you then.",
        time: "10:03 AM",
        aiCost: "$0.0041",
        toolCalls: ["booking.create"],
      },
      {
        id: "msg_005",
        sender: "system",
        body: "Booking BK-1001 created from conversation.",
        time: "10:03 AM",
      },
    ],
  };

  const result = await getAdminConversationDetailPageData(conversationId);
  const conversation =
    "success" in result && result.success
      ? result.data.conversation
      : fallbackConversation;

  return <AdminConversationDetailClient conversation={conversation} />;
}

