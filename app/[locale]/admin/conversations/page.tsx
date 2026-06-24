import { getAdminConversationsPageData } from "@/actions/admin";
import { parseAdminListQuery } from "@/lib/admin/data";
import type { AdminConversationRow } from "@/types/admin";
import AdminConversationsClient from "./client";

const fallbackConversations: AdminConversationRow[] = [
  {
    id: "conversation_1",
    business: "Elite Cuts Barbershop",
    customer: "Alex Rivera",
    phone: "+1 (555) 111-2222",
    lastMessage: "Perfect, see you at 2:30!",
    status: "resolved",
    aiHandled: true,
    escalated: false,
    intent: "book_appointment",
    aiCost: "$0.018",
    reviewStatus: "reviewed",
    bookingCreated: true,
    time: "5 min ago",
  },
  {
    id: "conversation_2",
    business: "Zen Wellness Spa",
    customer: "Maria Santos",
    phone: "+1 (555) 222-3333",
    lastMessage: "I'm really unhappy with my last visit",
    status: "escalated",
    aiHandled: false,
    escalated: true,
    intent: "complaint",
    aiCost: "$0.024",
    reviewStatus: "needs_follow_up",
    bookingCreated: false,
    time: "12 min ago",
  },
  {
    id: "conversation_3",
    business: "Fresh Fades Studio",
    customer: "James Chen",
    phone: "+1 (555) 333-4444",
    lastMessage: "Can I book for 3pm tomorrow?",
    status: "active",
    aiHandled: true,
    escalated: false,
    intent: "book_appointment",
    aiCost: "$0.011",
    reviewStatus: "unreviewed",
    bookingCreated: false,
    time: "18 min ago",
  },
];

interface AdminConversationsPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminConversationsPage({
  searchParams,
}: AdminConversationsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const result = await getAdminConversationsPageData(
    parseAdminListQuery(resolvedSearchParams),
  );

  const conversations =
    "success" in result && result.success
      ? result.data.conversations
      : fallbackConversations;

  return <AdminConversationsClient initialConversations={conversations} />;
}

