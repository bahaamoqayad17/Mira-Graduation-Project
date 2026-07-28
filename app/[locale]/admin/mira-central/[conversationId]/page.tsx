import { getAdminMiraCentralConversationDetailPageData } from "@/actions/admin";
import type { AdminMiraCentralConversationDetail } from "@/types/admin";
import AdminMiraCentralConversationDetailClient from "./client";

type AdminMiraCentralConversationDetailPageProps = {
  params: Promise<{
    conversationId: string;
  }>;
};

export default async function AdminMiraCentralConversationDetailPage({
  params,
}: AdminMiraCentralConversationDetailPageProps) {
  const { conversationId } = await params;
  const result = await getAdminMiraCentralConversationDetailPageData(
    conversationId,
  );

  const fallbackConversation: AdminMiraCentralConversationDetail = {
    id: conversationId,
    phoneNumber: "+15551234567",
    displayName: "Test Guest",
    channel: "admin_test",
    status: "active",
    flow: "guest_marketplace",
    currentAgent: "central_manager",
    source: "admin_dashboard",
    aiState: {
      currentFlow: "guest_marketplace",
      conversationStage: "admin_override",
    },
    selectedBusinessId: "",
    selectedProviderId: "",
    handoffTarget: "",
    lastMessageAt: "Jul 5, 2026, 11:46 AM",
    lastMessagePreview: "I have a provider in Jersey City that can take you at 5:30 PM.",
    createdAt: "Jul 5, 2026, 11:42 AM",
    updatedAt: "Jul 5, 2026, 11:46 AM",
    debugSummary: {
      totalMessages: 6,
      inboundMessages: 3,
      outboundMessages: 3,
      aiResponses: 3,
      modelCallCount: 3,
      toolCallCount: 2,
      promptTokens: 1200,
      completionTokens: 540,
      totalTokens: 1740,
      estimatedCostUsd: 0.023,
      totalDurationMs: 3850,
      averageDurationMs: 1283,
      modelsUsed: ["gpt-4.1-mini"],
      agentsUsed: ["central_manager", "guest_marketplace"],
      lastAiStatus: "completed",
      lastAiFinishedAt: "Jul 5, 2026, 11:46 AM",
    },
    messages: [
      {
        id: "central-msg-1",
        direction: "inbound",
        senderKind: "admin",
        senderLabel: "QA Tester",
        content: "I want a haircut in Jersey City tomorrow",
        responseKey: "",
        meta: null,
        aiUsage: null,
        toolCalls: [],
        createdAt: "Jul 5, 2026, 11:42 AM",
      },
      {
        id: "central-msg-2",
        direction: "outbound",
        senderKind: "mira",
        senderLabel: "MIRA Central",
        content: "I can help with that. Do you want the earliest opening or a specific time?",
        responseKey: "guest_marketplace.opening_prompt",
        meta: null,
        aiUsage: {
          estimatedCostUsd: 0.009,
          durationMs: 1120,
          totalTokens: 620,
        },
        toolCalls: [],
        createdAt: "Jul 5, 2026, 11:43 AM",
      },
    ],
  };

  const conversation =
    "success" in result && result.success
      ? result.data.conversation
      : fallbackConversation;

  return <AdminMiraCentralConversationDetailClient conversation={conversation} />;
}
