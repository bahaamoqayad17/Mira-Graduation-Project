"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type {
  AdminListQuery,
  AdminMiraCentralAnalytics,
  AdminMiraCentralConversationDetail,
  AdminMiraCentralConversationRow,
  AdminMiraCentralDetailPageData,
  AdminMiraCentralPageData,
  AdminMiraCentralSummary,
  AdminMiraCentralTestResponse,
  MiraCentralFlow,
  MiraCentralConversationStatus,
} from "@/types/admin";
import {
  asArray,
  asRecord,
  buildAdminQueryParams,
  formatDateTime,
  getActionErrorMessage,
  pickNumber,
  pickString,
  toList,
} from "@/lib/admin/data";

type PaginatedResponse<T> = {
  data?: T[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

const clampCentralFlow = (value: unknown): AdminMiraCentralConversationRow["flow"] => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "guest_marketplace" ||
    candidate === "business_setup" ||
    candidate === "support" ||
    candidate === "provider_help" ||
    candidate === "unknown"
  ) {
    return candidate;
  }

  return "unknown";
};

const clampCentralStatus = (
  value: unknown,
): AdminMiraCentralConversationRow["status"] => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "active" ||
    candidate === "resolved" ||
    candidate === "archived"
  ) {
    return candidate;
  }

  return "active";
};

const clampCentralChannel = (
  value: unknown,
): AdminMiraCentralConversationRow["channel"] => {
  const candidate = pickString(value).toLowerCase();
  return candidate === "sms" ? "sms" : "admin_test";
};

const clampCentralSource = (
  value: unknown,
): AdminMiraCentralConversationRow["source"] => {
  const candidate = pickString(value).toLowerCase();
  return candidate === "twilio_central" ? "twilio_central" : "admin_dashboard";
};

const mapSummary = (payload: unknown): AdminMiraCentralSummary => {
  const record = asRecord(payload) ?? {};

  return {
    generatedAt: formatDateTime(record.generatedAt),
    periodStart: formatDateTime(record.periodStart),
    periodEnd: formatDateTime(record.periodEnd),
    totalConversations: pickNumber(record.totalConversations),
    activeConversations: pickNumber(record.activeConversations),
    totalMessages: pickNumber(record.totalMessages),
    totalLeads: pickNumber(record.totalLeads),
    qualifiedLeads: pickNumber(record.qualifiedLeads),
    totalSupportIntakes: pickNumber(record.totalSupportIntakes),
    recommendationReadyConversations: pickNumber(
      record.recommendationReadyConversations,
    ),
  };
};

const mapAnalytics = (payload: unknown): AdminMiraCentralAnalytics => {
  const record = asRecord(payload) ?? {};

  return {
    generatedAt: formatDateTime(record.generatedAt),
    periodStart: formatDateTime(record.periodStart),
    periodEnd: formatDateTime(record.periodEnd),
    conversationsStarted: pickNumber(record.conversationsStarted),
    flowDistribution: asArray(record.flowDistribution).map((item) => {
      const flowRecord = asRecord(item) ?? {};
      return {
        flow: clampCentralFlow(flowRecord.flow),
        conversations: pickNumber(flowRecord.conversations),
      };
    }),
    leadCaptureRate: pickNumber(record.leadCaptureRate),
    supportEscalationRate: pickNumber(record.supportEscalationRate),
    recommendationRate: pickNumber(record.recommendationRate),
    averageLatencyMs: pickNumber(record.averageLatencyMs),
    averageCostUsd: pickNumber(record.averageCostUsd),
  };
};

const mapConversationRow = (payload: unknown): AdminMiraCentralConversationRow => {
  const record = asRecord(payload) ?? {};

  return {
    id: pickString(record.id || record._id, "central-conversation"),
    phoneNumber: pickString(record.phoneNumber, "No phone"),
    displayName: pickString(record.displayName, "Unknown contact"),
    channel: clampCentralChannel(record.channel),
    status: clampCentralStatus(record.status),
    flow: clampCentralFlow(record.flow),
    currentAgent: pickString(record.currentAgent, "central_manager"),
    source: clampCentralSource(record.source),
    messageCount: pickNumber(record.messageCount),
    lastMessageAt: formatDateTime(record.lastMessageAt),
    lastMessagePreview: pickString(record.lastMessagePreview, "No messages yet"),
    createdAt: formatDateTime(record.createdAt),
    updatedAt: formatDateTime(record.updatedAt),
  };
};

const mapDebugSummary = (
  payload: unknown,
): AdminMiraCentralConversationDetail["debugSummary"] => {
  const record = asRecord(payload) ?? {};

  return {
    totalMessages: pickNumber(record.totalMessages),
    inboundMessages: pickNumber(record.inboundMessages),
    outboundMessages: pickNumber(record.outboundMessages),
    aiResponses: pickNumber(record.aiResponses),
    modelCallCount: pickNumber(record.modelCallCount),
    toolCallCount: pickNumber(record.toolCallCount),
    promptTokens: pickNumber(record.promptTokens),
    completionTokens: pickNumber(record.completionTokens),
    totalTokens: pickNumber(record.totalTokens),
    estimatedCostUsd: pickNumber(record.estimatedCostUsd),
    totalDurationMs: pickNumber(record.totalDurationMs),
    averageDurationMs: pickNumber(record.averageDurationMs),
    modelsUsed: asArray(record.modelsUsed).map((item) => pickString(item)),
    agentsUsed: asArray(record.agentsUsed).map((item) => pickString(item)),
    lastAiStatus: pickString(record.lastAiStatus),
    lastAiFinishedAt: formatDateTime(record.lastAiFinishedAt),
  };
};

const mapMessage = (payload: unknown) => {
  const record = asRecord(payload) ?? {};

  return {
    id: pickString(record.id || record._id, "message"),
    direction: pickString(record.direction, "outbound"),
    senderKind: pickString(record.senderKind, "system"),
    senderLabel: pickString(record.senderLabel, "System"),
    content: pickString(record.content),
    responseKey: pickString(record.responseKey),
    meta: asRecord(record.meta),
    aiUsage: asRecord(record.aiUsage),
    toolCalls: asArray(record.toolCalls).map((item) => asRecord(item) ?? {}),
    createdAt: formatDateTime(record.createdAt),
  };
};

const mapConversationDetail = (
  payload: unknown,
  fallbackId: string,
): AdminMiraCentralConversationDetail => {
  const record = asRecord(payload) ?? {};

  return {
    id: pickString(record.id || record._id, fallbackId),
    phoneNumber: pickString(record.phoneNumber, "No phone"),
    displayName: pickString(record.displayName, "Unknown contact"),
    channel: clampCentralChannel(record.channel),
    status: clampCentralStatus(record.status),
    flow: clampCentralFlow(record.flow),
    currentAgent: pickString(record.currentAgent, "central_manager"),
    source: clampCentralSource(record.source),
    aiState: asRecord(record.aiState),
    selectedBusinessId: pickString(record.selectedBusinessId),
    selectedProviderId: pickString(record.selectedProviderId),
    handoffTarget: pickString(record.handoffTarget),
    lastMessageAt: formatDateTime(record.lastMessageAt),
    lastMessagePreview: pickString(record.lastMessagePreview, "No messages yet"),
    createdAt: formatDateTime(record.createdAt),
    updatedAt: formatDateTime(record.updatedAt),
    debugSummary: mapDebugSummary(record.debugSummary),
    messages: asArray(record.messages).map(mapMessage),
  };
};

const mapTestResponse = (payload: unknown): AdminMiraCentralTestResponse => {
  const record = asRecord(payload) ?? {};
  const traceRecord = asRecord(record.trace) ?? {};

  return {
    sessionId: pickString(record.sessionId),
    channel: clampCentralChannel(record.channel),
    flow: pickString(record.flow, "unknown"),
    responseKey: pickString(record.responseKey),
    message: pickString(record.message),
    trace: {
      runtime: pickString(traceRecord.runtime),
      scope: pickString(traceRecord.scope),
      step: pickString(traceRecord.step),
      agent: pickString(traceRecord.agent),
    },
  };
};

export async function getAdminMiraCentralPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminMiraCentralPageData>> {
  const params = buildAdminQueryParams(query);

  const [summaryResult, analyticsResult, conversationsResult] =
    await Promise.allSettled([
      axios.get<unknown>("admin/mira-central/summary", { params }),
      axios.get<unknown>("admin/mira-central/analytics", { params }),
      axios.get<PaginatedResponse<unknown>>("admin/mira-central/conversations", {
        params,
      }),
    ]);

  if (
    summaryResult.status === "rejected" &&
    analyticsResult.status === "rejected" &&
    conversationsResult.status === "rejected"
  ) {
    return {
      error: getActionErrorMessage(
        summaryResult.reason,
        "Failed to fetch Mira Central admin data",
      ),
    };
  }

  return {
    success: true,
    data: {
      summary:
        summaryResult.status === "fulfilled"
          ? mapSummary(summaryResult.value.data)
          : mapSummary({}),
      analytics:
        analyticsResult.status === "fulfilled"
          ? mapAnalytics(analyticsResult.value.data)
          : mapAnalytics({}),
      conversations:
        conversationsResult.status === "fulfilled"
          ? toList(conversationsResult.value.data).map(mapConversationRow)
          : [],
    },
  };
}

export async function getAdminMiraCentralConversationDetailPageData(
  conversationId: string,
): Promise<ActionResult<AdminMiraCentralDetailPageData>> {
  try {
    const response = await axios.get<unknown>(
      `admin/mira-central/conversations/${conversationId}`,
    );

    return {
      success: true,
      data: {
        conversation: mapConversationDetail(response.data, conversationId),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to fetch Mira Central conversation detail",
      ),
    };
  }
}

export async function sendAdminMiraCentralTestMessage(input: {
  message: string;
  sessionId?: string;
  phoneNumber?: string;
  displayName?: string;
}): Promise<ActionResult<AdminMiraCentralTestResponse>> {
  try {
    const response = await axios.post<unknown>(
      "admin/mira-central/test-message",
      input,
    );

    return {
      success: true,
      data: mapTestResponse(response.data),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to send Mira Central test message",
      ),
    };
  }
}

export async function sendAdminMiraCentralConversationMessage(
  conversationId: string,
  message: string,
): Promise<ActionResult<AdminMiraCentralTestResponse>> {
  try {
    const response = await axios.post<unknown>(
      `admin/mira-central/conversations/${conversationId}/messages`,
      { message },
    );

    return {
      success: true,
      data: mapTestResponse(response.data),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to continue Mira Central conversation",
      ),
    };
  }
}

export async function updateAdminMiraCentralConversationStatus(
  conversationId: string,
  status: MiraCentralConversationStatus,
): Promise<ActionResult<AdminMiraCentralConversationDetail>> {
  try {
    const response = await axios.patch<unknown>(
      `admin/mira-central/conversations/${conversationId}/status`,
      { status },
    );

    return {
      success: true,
      data: mapConversationDetail(response.data, conversationId),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to update Mira Central conversation status",
      ),
    };
  }
}

export async function updateAdminMiraCentralConversationFlow(
  conversationId: string,
  flow: MiraCentralFlow,
): Promise<ActionResult<AdminMiraCentralConversationDetail>> {
  try {
    const response = await axios.patch<unknown>(
      `admin/mira-central/conversations/${conversationId}/flow`,
      { flow },
    );

    return {
      success: true,
      data: mapConversationDetail(response.data, conversationId),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to override Mira Central conversation flow",
      ),
    };
  }
}
