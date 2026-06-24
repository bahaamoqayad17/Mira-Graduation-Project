"use server";

import { isAxiosError } from "axios";
import axios from "@/lib/axios";
import type {
  ApiCustomerFeedback,
  ApiProviderFeedback,
  CustomerFeedbackTokenValidation,
  ProviderFeedbackTokenValidation,
} from "@/types/feedback";

type ApiErrorData = {
  message?: string;
  error?: string;
};

type ActionResult<T> = { success: true; data: T } | { error: string };

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "pdf"]);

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

const buildPayload = (formData: FormData, fields: string[]) => {
  const payload: Record<string, string> = {};

  for (const field of fields) {
    const value = toStringValue(formData.get(field));
    if (value) {
      payload[field] = value;
    }
  }

  return payload;
};

const submitPayload = async <T>(
  endpoint: string,
  payload: Record<string, string>,
  files: File[],
) => {
  if (files.length === 0) {
    const response = await axios.post(endpoint, payload);
    return response.data as T;
  }

  const multipart = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    multipart.append(key, value);
  });
  files.forEach((file) => multipart.append("attachments", file));

  const response = await axios.post(endpoint, multipart);

  return response.data as T;
};

export async function validateCustomerFeedbackToken(
  token?: string,
): Promise<CustomerFeedbackTokenValidation> {
  if (!token?.trim()) {
    return {
      valid: false,
      source: "public_link",
      businessSpecific: false,
      customerSpecific: false,
    };
  }

  try {
    const params = new URLSearchParams({ token: token.trim() });
    const response = await axios.get(
      `feedback/customer/validate-token?${params.toString()}`,
    );
    return response.data as CustomerFeedbackTokenValidation;
  } catch (error: unknown) {
    console.error("Validate customer feedback token error:", error);
    return {
      valid: false,
      source: "public_link",
      businessSpecific: false,
      customerSpecific: false,
    };
  }
}

export async function validateProviderFeedbackToken(
  token?: string,
): Promise<ProviderFeedbackTokenValidation> {
  if (!token?.trim()) {
    return {
      valid: false,
      source: "public_link",
      businessSpecific: false,
      providerSpecific: false,
    };
  }

  try {
    const params = new URLSearchParams({ token: token.trim() });
    const response = await axios.get(
      `feedback/provider/validate-token?${params.toString()}`,
    );
    return response.data as ProviderFeedbackTokenValidation;
  } catch (error: unknown) {
    console.error("Validate provider feedback token error:", error);
    return {
      valid: false,
      source: "public_link",
      businessSpecific: false,
      providerSpecific: false,
    };
  }
}

export async function submitCustomerFeedback(
  formData: FormData,
): Promise<ActionResult<ApiCustomerFeedback>> {
  const files = getSubmittedFiles(formData);
  const attachmentError = validateAttachments(files);
  if (attachmentError) return { error: attachmentError };

  const payload = buildPayload(formData, [
    "feedbackToken",
    "firstName",
    "lastName",
    "phoneNumber",
    "email",
    "business",
    "source",
    "bookingExperience",
    "understoodRequest",
    "wouldUseAgain",
    "likedMost",
    "confusingOrNeedsImprovement",
  ]);

  if (!payload.bookingExperience) {
    return { error: "Please choose how the booking experience felt." };
  }

  if (payload.feedbackToken) {
    delete payload.business;
  }

  if (!payload.source) {
    payload.source = payload.feedbackToken ? "mira_followup" : "public_link";
  }

  try {
    const data = await submitPayload<ApiCustomerFeedback>(
      "feedback/customer",
      payload,
      files,
    );
    return { success: true, data };
  } catch (error: unknown) {
    console.error("Submit customer feedback error:", error);
    return {
      error: getErrorMessage(error, "Failed to submit feedback"),
    };
  }
}

export async function submitProviderFeedback(
  formData: FormData,
): Promise<ActionResult<ApiProviderFeedback>> {
  const files = getSubmittedFiles(formData);
  const attachmentError = validateAttachments(files);
  if (attachmentError) return { error: attachmentError };

  const payload = buildPayload(formData, [
    "business",
    "providerUser",
    "providerMember",
    "feedbackToken",
    "firstName",
    "lastName",
    "shopName",
    "instagram",
    "city",
    "phoneNumber",
    "email",
    "source",
    "likelihoodOfUse",
    "savesTime",
    "miraClarity",
    "bookingAccuracy",
    "wouldPay",
    "likedMost",
    "confusingOrNeedsImprovement",
    "oneThingForYes",
    "completedBookingFlows",
  ]);

  if (!payload.likelihoodOfUse) {
    return { error: "Please choose how likely you would be to use Mira." };
  }

  if (payload.feedbackToken) {
    delete payload.business;
    delete payload.providerUser;
    delete payload.providerMember;
  }

  if (!payload.source) {
    payload.source = payload.feedbackToken ? "qr_code" : "public_link";
  }

  try {
    const data = await submitPayload<ApiProviderFeedback>(
      "feedback/provider",
      payload,
      files,
    );
    return { success: true, data };
  } catch (error: unknown) {
    console.error("Submit provider feedback error:", error);
    return {
      error: getErrorMessage(error, "Failed to submit feedback"),
    };
  }
}

export async function getCustomerFeedback() {
  try {
    const response = await axios.get("feedback/customer");
    return { success: true, data: response.data as ApiCustomerFeedback[] };
  } catch (error: unknown) {
    console.error("Get customer feedback error:", error);
    return {
      error: getErrorMessage(error, "Failed to fetch customer feedback"),
    };
  }
}

export async function getCustomerFeedbackById(id: string) {
  try {
    const response = await axios.get(`feedback/customer/${id}`);
    return { success: true, data: response.data as ApiCustomerFeedback };
  } catch (error: unknown) {
    console.error("Get customer feedback item error:", error);
    return {
      error: getErrorMessage(error, "Failed to fetch customer feedback"),
    };
  }
}

export async function getProviderFeedback() {
  try {
    const response = await axios.get("feedback/provider");
    return { success: true, data: response.data as ApiProviderFeedback[] };
  } catch (error: unknown) {
    console.error("Get provider feedback error:", error);
    return {
      error: getErrorMessage(error, "Failed to fetch provider feedback"),
    };
  }
}

export async function getProviderFeedbackById(id: string) {
  try {
    const response = await axios.get(`feedback/provider/${id}`);
    return { success: true, data: response.data as ApiProviderFeedback };
  } catch (error: unknown) {
    console.error("Get provider feedback item error:", error);
    return {
      error: getErrorMessage(error, "Failed to fetch provider feedback"),
    };
  }
}

export async function createProviderFeedbackToken(data: {
  providerUserId?: string;
  providerMemberId?: string;
  source?: "qr_code" | "manual_link" | "public_link" | "dashboard";
}) {
  try {
    const response = await axios.post("feedback/provider/token", data);
    return { success: true, data: response.data as { token: string; url: string } };
  } catch (error: unknown) {
    console.error("Create provider feedback token error:", error);
    return {
      error: getErrorMessage(error, "Failed to create provider feedback link"),
    };
  }
}

export async function createCustomerFeedbackToken(data: {
  customerId?: string;
  completedBookingFlows?: number;
  source?: "mira_followup" | "qr_code" | "manual_link" | "public_link" | "dashboard";
}) {
  try {
    const response = await axios.post("feedback/customer/token", data);
    return {
      success: true,
      data: response.data as { token: string; url: string },
    };
  } catch (error: unknown) {
    console.error("Create customer feedback token error:", error);
    return {
      error: getErrorMessage(error, "Failed to create customer feedback link"),
    };
  }
}
