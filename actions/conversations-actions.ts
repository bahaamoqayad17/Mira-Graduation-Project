"use server";

import axios from "@/lib/axios";
import type {
  ApiConversation,
  SendConversationMessageInput,
} from "@/types/conversation";
import { revalidateConversationsPages } from "@/actions/revalidate";

// ---------------------------------------------------------------------------
// List conversations (with messages)
// GET /conversations — admin, owner, manager, staff
// ---------------------------------------------------------------------------

export async function getConversations(): Promise<
  { success: true; data: ApiConversation[] } | { error: string }
> {
  try {
    const response = await axios.get<ApiConversation[]>("conversations");
    const data = Array.isArray(response.data) ? response.data : [];
    return { success: true, data };
  } catch (error: unknown) {
    const err = error as {
      response?: { data?: { message?: string; error?: string } };
    };
    console.error("Get conversations error:", error);
    const errorMessage =
      err.response?.data?.message ??
      err.response?.data?.error ??
      "Failed to fetch conversations";
    return { error: errorMessage };
  }
}

// ---------------------------------------------------------------------------
// Toggle AI agent for a conversation
// PATCH /conversations/:id/toggle-ai — admin, owner, manager, staff
// ---------------------------------------------------------------------------

export async function toggleConversationAi(
  id: string,
): Promise<{ success: true; data: ApiConversation } | { error: string }> {
  try {
    const response = await axios.patch<ApiConversation>(
      `conversations/${id}/toggle-ai`,
    );
    revalidateConversationsPages();
    return { success: true, data: response.data };
  } catch (error: unknown) {
    const err = error as {
      response?: { data?: { message?: string; error?: string } };
    };
    console.error("Toggle conversation AI error:", error);
    const errorMessage =
      err.response?.data?.message ??
      err.response?.data?.error ??
      "Failed to toggle AI agent";
    return { error: errorMessage };
  }
}

// ---------------------------------------------------------------------------
// Send a message to a conversation
// POST /conversations/:id/messages — admin, owner, manager, staff
// ---------------------------------------------------------------------------

export async function sendConversationMessage(
  conversationId: string,
  payload: SendConversationMessageInput,
): Promise<{ success: true; data: unknown } | { error: string }> {
  try {
    const body: Record<string, unknown> = {
      content: payload.content,
    };
    if (payload.direction != null) body.direction = payload.direction;
    if (payload.sender != null) body.sender = payload.sender;

    const response = await axios.post(
      `conversations/${conversationId}/messages`,
      body,
    );
    revalidateConversationsPages();
    return { success: true, data: response.data };
  } catch (error: unknown) {
    const err = error as {
      response?: { data?: { message?: string; error?: string } };
    };
    console.error("Send conversation message error:", error);
    const errorMessage =
      err.response?.data?.message ??
      err.response?.data?.error ??
      "Failed to send message";
    return { error: errorMessage };
  }
}
