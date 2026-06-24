"use server";

import { isAxiosError } from "axios";
import axios from "@/lib/axios";
import { AiResponseLength, AiTone } from "@/types/ai";
import {
  revalidateAiTrainingPages,
  revalidateSettingsPages,
} from "@/actions/revalidate";

type ApiErrorData = {
  message?: string;
  error?: string;
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) {
    const data = error.response?.data as ApiErrorData | undefined;
    return data?.message ?? data?.error ?? fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

/**
 * Sends a message to the ai/conversation API for a given customer.
 * Request: POST ai/conversation { message: string, customerId: string }
 * Response: { reply?: string; message?: string; content?: string } or string
 */
export async function sendAiConversation(payload: {
  message: string;
  customerId: string;
}) {
  try {
    const response = await axios.post<
      | {
          reply?: string;
          message?: string;
          content?: string;
        }
      | string
    >("ai/conversation", payload);

    const text = (response.data as { response?: string }).response;

    return { success: true, data: { reply: text } };
  } catch (error) {
    console.error("AI conversation error:", error);
    const errorMessage = getErrorMessage(error, "Failed to get AI response");
    return { error: errorMessage };
  }
}

/**
 * Resets a customer's AI conversation history.
 * Request: POST conversation/reset { customerId: string }
 */
export async function resetAiConversation(payload: { customerId: string }) {
  try {
    const response = await axios.post("ai/conversation/reset", payload);
    return { success: true, data: response.data };
  } catch (error) {
    console.error("Reset AI conversation error:", error);
    const errorMessage = getErrorMessage(error, "Failed to reset conversation");
    return { error: errorMessage };
  }
}

export async function setPreferredResponse(payload: {
  preferredResponse: string;
  userMessage: string;
  originalResponse: string;
}) {
  try {
    const response = await axios.post(
      `businesses/ai/preferred-response`,
      payload,
    );
    revalidateAiTrainingPages();
    return { success: true, data: response.data };
  } catch (error) {
    console.error("Set preferred response error:", error);
    const errorMessage = getErrorMessage(
      error,
      "Failed to set preferred response",
    );
    return { error: errorMessage };
  }
}

export async function getAiSettings() {
  try {
    const response = await axios.get(`businesses/ai/settings`);

    return { success: true, data: response.data };
  } catch (error) {
    console.error("Get AI settings error:", error);
    const errorMessage = getErrorMessage(error, "Failed to get AI settings");
    return { error: errorMessage };
  }
}

export async function updateAiSettings(payload: {
  tone: AiTone;
  responseLength: AiResponseLength;
  useEmojis: boolean;
  alwaysGreetByName: boolean;
  askForPaymentBeforeConfirm: boolean;
  greetingMessage?: string;
  fallbackMessage?: string;
  customPrompt?: string;
}) {
  try {
    const response = await axios.patch(`businesses/ai/settings`, payload);
    revalidateAiTrainingPages();
    revalidateSettingsPages();

    return { success: true, data: response.data };
  } catch (error) {
    console.error("Update AI settings error:", error);
    const errorMessage = getErrorMessage(error, "Failed to update AI settings");
    return { error: errorMessage };
  }
}

export async function getAiTrainingMessages() {
  try {
    const response = await axios.get(`businesses/ai/messages`);
    return { success: true, data: response.data };
  } catch (error) {
    console.error("Get AI training messages error:", error);
    const errorMessage = getErrorMessage(
      error,
      "Failed to get AI training messages",
    );
    return { error: errorMessage };
  }
}

export async function addAiTrainingMessage(payload: {
  userMessage: string;
  preferredResponse: string;
}) {
  try {
    const response = await axios.post(`businesses/ai/messages`, payload);
    revalidateAiTrainingPages();
    return { success: true, data: response.data };
  } catch (error) {
    console.error("Add AI training messages error:", error);
    const errorMessage = getErrorMessage(
      error,
      "Failed to add AI training messages",
    );
    return { error: errorMessage };
  }
}

export async function updateAiTrainingMessage(payload: {
  id: string;
  userMessage: string;
  preferredResponse: string;
}) {
  try {
    const response = await axios.patch(
      `businesses/ai/messages/${payload.id}`,
      payload,
    );
    revalidateAiTrainingPages();
    return { success: true, data: response.data };
  } catch (error) {
    console.error("Update AI training messages error:", error);
    const errorMessage = getErrorMessage(
      error,
      "Failed to update AI training messages",
    );
    return { error: errorMessage };
  }
}

export async function deleteAiTrainingMessage(id: string) {
  try {
    const response = await axios.delete(`businesses/ai/messages/${id}`);
    revalidateAiTrainingPages();
    return { success: true, data: response.data };
  } catch (error) {
    console.error("Delete AI training messages error:", error);
    const errorMessage = getErrorMessage(
      error,
      "Failed to delete AI training messages",
    );
    return { error: errorMessage };
  }
}
