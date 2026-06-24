import Client, { type AiTrainingCustomer } from "./client";
import { getCustomers } from "@/actions/customer-actions";
import { getAiSettings, getAiTrainingMessages } from "@/actions/ai-actions";
import type { AiSettings, AiTrainingMessage } from "@/types/ai";

export default async function AITrainingPage() {
  const [customersResult, aiSettingsResult, messagesResult] = await Promise.all(
    [getCustomers(10), getAiSettings(), getAiTrainingMessages()],
  );

  const raw = customersResult?.data;
  const customers: AiTrainingCustomer[] = Array.isArray(raw)
    ? raw
    : raw &&
        typeof raw === "object" &&
        Array.isArray((raw as { data?: unknown[] }).data)
      ? (raw as { data: AiTrainingCustomer[] }).data
      : [];

  const initialAiSettings: AiSettings | undefined =
    aiSettingsResult && "data" in aiSettingsResult && aiSettingsResult.data
      ? (aiSettingsResult.data as AiSettings)
      : undefined;

  const rawMessages =
    messagesResult && "data" in messagesResult ? messagesResult.data : null;
  const initialTrainingMessages: AiTrainingMessage[] =
    rawMessages &&
    typeof rawMessages === "object" &&
    Array.isArray((rawMessages as { messages?: AiTrainingMessage[] }).messages)
      ? (rawMessages as { messages: AiTrainingMessage[] }).messages
      : [];

  return (
    <Client
      customers={customers}
      initialAiSettings={initialAiSettings}
      initialTrainingMessages={initialTrainingMessages}
    />
  );
}
