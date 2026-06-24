"use server";

import { isAxiosError } from "axios";
import axios from "@/lib/axios";
import { revalidateSupportTicketPages } from "@/actions/revalidate";
import type {
  ApiSupportTicket,
  ApiSupportTicketMessage,
} from "@/types/support-ticket";

type ApiErrorData = {
  message?: string | string[];
  error?: string;
  details?: {
    message?: string | string[];
    error?: string;
  };
};

type ActionResult<T> = { success: true; data: T } | { error: string };

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "pdf"]);

const getErrorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) {
    const data = error.response?.data as ApiErrorData | undefined;
    const message = data?.details?.message ?? data?.message;
    if (Array.isArray(message)) return message.join(" ");
    return message ?? data?.details?.error ?? data?.error ?? fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

const toStringValue = (value: FormDataEntryValue | null) =>
  typeof value === "string" ? value.trim() : "";

const isFileEntry = (value: FormDataEntryValue): value is File =>
  typeof value === "object" &&
  value !== null &&
  "name" in value &&
  "size" in value &&
  typeof (value as File).arrayBuffer === "function";

const getSubmittedFiles = (formData: FormData) =>
  formData
    .getAll("attachments")
    .filter((value): value is File => isFileEntry(value) && value.size > 0);

const getFileExtension = (fileName: string) =>
  fileName.split(".").pop()?.toLowerCase() ?? "";

const validateAttachments = (files: File[]) => {
  if (files.length > MAX_FILES) {
    return `You can upload up to ${MAX_FILES} files.`;
  }

  for (const file of files) {
    if (file.size > MAX_FILE_SIZE) {
      return `${file.name} is larger than 10MB.`;
    }

    if (!ALLOWED_EXTENSIONS.has(getFileExtension(file.name))) {
      return `${file.name} is not supported. Please upload JPG, PNG, WEBP, or PDF files.`;
    }
  }

  return null;
};

const parseJsonField = (value: string) => {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
};

const buildPayload = (formData: FormData, fields: string[]) => {
  const payload: Record<string, unknown> = {};

  for (const field of fields) {
    const value = toStringValue(formData.get(field));
    if (!value) continue;

    payload[field] =
      field === "tags" || field === "context" ? parseJsonField(value) : value;
  }

  return payload;
};

const submitPayload = async <T>(
  endpoint: string,
  payload: Record<string, unknown>,
  files: File[],
) => {
  if (files.length === 0) {
    const response = await axios.post(endpoint, payload);
    return response.data as T;
  }

  const multipart = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (key === "tags" || key === "context") {
      multipart.append(key, JSON.stringify(value));
      return;
    }

    if (typeof value === "string") {
      multipart.append(key, value);
    }
  });
  files.forEach((file) => multipart.append("attachments", file));

  const response = await axios.post(endpoint, multipart);

  return response.data as T;
};

export async function getSupportTickets() {
  try {
    const response = await axios.get("support-tickets");
    return { success: true, data: response.data as ApiSupportTicket[] };
  } catch (error: unknown) {
    console.error("Get support tickets error:", error);
    return {
      error: getErrorMessage(error, "Failed to fetch support tickets"),
    };
  }
}

export async function getSupportTicketById(id: string) {
  try {
    const response = await axios.get(`support-tickets/${id}`);
    return { success: true, data: response.data as ApiSupportTicket };
  } catch (error: unknown) {
    console.error("Get support ticket error:", error);
    return {
      error: getErrorMessage(error, "Failed to fetch support ticket"),
    };
  }
}

export async function getSupportTicketMessages(id: string) {
  try {
    const response = await axios.get(`support-tickets/${id}/messages`);
    return { success: true, data: response.data as ApiSupportTicketMessage[] };
  } catch (error: unknown) {
    console.error("Get support ticket messages error:", error);
    return {
      error: getErrorMessage(error, "Failed to fetch support ticket messages"),
    };
  }
}

export async function createSupportTicket(
  formData: FormData,
): Promise<ActionResult<ApiSupportTicket>> {
  const files = getSubmittedFiles(formData);
  const attachmentError = validateAttachments(files);
  if (attachmentError) return { error: attachmentError };

  const payload = buildPayload(formData, [
    "customer",
    "conversation",
    "reportedByType",
    "title",
    "description",
    "issueType",
    "severity",
    "tags",
    "sourcePage",
    "context",
  ]);

  if (typeof payload.title !== "string" || !payload.title) {
    return { error: "Title is required." };
  }

  if (typeof payload.description !== "string" || !payload.description) {
    return { error: "Description is required." };
  }

  try {
    const data = await submitPayload<ApiSupportTicket>(
      "support-tickets",
      payload,
      files,
    );
    await revalidateSupportTicketPages();
    return { success: true, data };
  } catch (error: unknown) {
    console.error("Create support ticket error:", error);
    return {
      error: getErrorMessage(error, "Failed to create support ticket"),
    };
  }
}

export async function replyToSupportTicket(
  id: string,
  formData: FormData,
): Promise<ActionResult<ApiSupportTicketMessage>> {
  const files = getSubmittedFiles(formData);
  const attachmentError = validateAttachments(files);
  if (attachmentError) return { error: attachmentError };

  const payload = buildPayload(formData, [
    "senderType",
    "message",
    "isInternal",
  ]);

  if (!payload.message) return { error: "Message is required." };
  if (!payload.senderType) payload.senderType = "business";
  if (!payload.isInternal) payload.isInternal = "false";

  try {
    const data = await submitPayload<ApiSupportTicketMessage>(
      `support-tickets/${id}/messages`,
      payload,
      files,
    );
    await revalidateSupportTicketPages();
    return { success: true, data };
  } catch (error: unknown) {
    console.error("Reply to support ticket error:", error);
    return {
      error: getErrorMessage(error, "Failed to send reply"),
    };
  }
}
