import { getAdminMiraCentralPageData } from "@/actions/admin";
import { parseAdminListQuery } from "@/lib/admin/data";
import type {
  AdminMiraCentralAnalytics,
  AdminMiraCentralConversationRow,
  AdminMiraCentralSummary,
} from "@/types/admin";
import AdminMiraCentralClient from "./client";

const fallbackSummary: AdminMiraCentralSummary = {
  generatedAt: "Jul 5, 2026, 12:00 PM",
  periodStart: "Jul 1, 2026, 12:00 AM",
  periodEnd: "Jul 5, 2026, 12:00 PM",
  totalConversations: 184,
  activeConversations: 29,
  totalMessages: 1386,
  totalLeads: 58,
  qualifiedLeads: 19,
  totalSupportIntakes: 22,
  recommendationReadyConversations: 47,
};

const fallbackAnalytics: AdminMiraCentralAnalytics = {
  generatedAt: "Jul 5, 2026, 12:00 PM",
  periodStart: "Jul 1, 2026, 12:00 AM",
  periodEnd: "Jul 5, 2026, 12:00 PM",
  conversationsStarted: 184,
  flowDistribution: [
    { flow: "guest_marketplace", conversations: 72 },
    { flow: "business_setup", conversations: 58 },
    { flow: "support", conversations: 28 },
    { flow: "provider_help", conversations: 18 },
    { flow: "unknown", conversations: 8 },
  ],
  leadCaptureRate: 32.8,
  supportEscalationRate: 21.7,
  recommendationRate: 64.1,
  averageLatencyMs: 1240,
  averageCostUsd: 0.018,
};

const fallbackConversations: AdminMiraCentralConversationRow[] = [
  {
    id: "central_001",
    phoneNumber: "+15551234567",
    displayName: "Test Guest",
    channel: "admin_test",
    status: "active",
    flow: "guest_marketplace",
    currentAgent: "central_manager",
    source: "admin_dashboard",
    messageCount: 6,
    lastMessageAt: "Jul 5, 2026, 11:46 AM",
    lastMessagePreview: "I have a provider in Jersey City that can take you at 5:30 PM.",
    createdAt: "Jul 5, 2026, 11:42 AM",
    updatedAt: "Jul 5, 2026, 11:46 AM",
  },
  {
    id: "central_002",
    phoneNumber: "+19735550123",
    displayName: "Salon Owner Lead",
    channel: "sms",
    status: "resolved",
    flow: "business_setup",
    currentAgent: "central_manager",
    source: "twilio_central",
    messageCount: 11,
    lastMessageAt: "Jul 5, 2026, 10:14 AM",
    lastMessagePreview: "Great. I can walk you through setting up MIRA for your shop.",
    createdAt: "Jul 5, 2026, 10:02 AM",
    updatedAt: "Jul 5, 2026, 10:14 AM",
  },
  {
    id: "central_003",
    phoneNumber: "+19735559876",
    displayName: "Provider Help",
    channel: "sms",
    status: "archived",
    flow: "provider_help",
    currentAgent: "provider_help_agent",
    source: "twilio_central",
    messageCount: 4,
    lastMessageAt: "Jul 4, 2026, 3:08 PM",
    lastMessagePreview: "I can pass this to support_ops with your account context.",
    createdAt: "Jul 4, 2026, 2:55 PM",
    updatedAt: "Jul 4, 2026, 3:08 PM",
  },
];

interface AdminMiraCentralPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminMiraCentralPage({
  searchParams,
}: AdminMiraCentralPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const result = await getAdminMiraCentralPageData(
    parseAdminListQuery(resolvedSearchParams),
  );

  const pageData =
    "success" in result && result.success
      ? result.data
      : {
          summary: fallbackSummary,
          analytics: fallbackAnalytics,
          conversations: fallbackConversations,
        };

  return <AdminMiraCentralClient {...pageData} />;
}
