"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import {
  ApiBusiness,
  ApiBusinessBillingInvoiceDetail,
  ApiBusinessBillingSummary,
  ApiBusinessSetupStatus,
  BusinessFormData,
} from "@/types/business";
import { ApiDashboardOverview } from "@/types/dashboard";
import { redirect } from "next/navigation";
import {
  revalidateDashboardLayout,
  revalidateSettingsPages,
} from "@/actions/revalidate";

type UnauthorizedLikeError = {
  status?: number;
  isUnauthorized?: boolean;
  response?: {
    status?: number;
    data?: {
      message?: string;
      error?: string;
    };
  };
};

const isUnauthorizedError = (error: unknown) => {
  const e = error as UnauthorizedLikeError;
  return (
    e?.isUnauthorized === true || e?.status === 401 || e?.response?.status === 401
  );
};

const shouldTryNextEndpoint = (error: unknown) => {
  const e = error as UnauthorizedLikeError;
  const status = e?.response?.status || e?.status;
  return status === 404 || status === 405;
};

// Get Business Info
export async function getBusiness() {
  try {
    const response = await axios.get(`businesses/info`);
    return { success: true, data: response.data as ApiBusiness };
  } catch (error: unknown) {
    const err = error as UnauthorizedLikeError;
    console.error("Get business error:", error);
    const errorMessage =
      (isUnauthorizedError(error) ? "Unauthorized" : undefined) ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      "Failed to fetch business information";
    return { error: errorMessage };
  }
}

// Update Business Info
export async function updateBusiness(data: Partial<BusinessFormData>) {
  try {
    const response = await axios.patch(`businesses`, data);
    revalidateDashboardLayout();
    revalidateSettingsPages();
    return { success: true, data: response.data as ApiBusiness };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      redirect("/login");
    }

    const err = error as UnauthorizedLikeError;
    console.error("Update business error:", error);
    const errorMessage =
      err.response?.data?.message ||
      err.response?.data?.error ||
      "Failed to update business information";
    return { error: errorMessage };
  }
}

// Update Business Info
export async function getDashboardData() {
  try {
    const response = await axios.get(`dashboard/overview`);
    return { success: true, data: response.data as ApiDashboardOverview };
  } catch (error: unknown) {
    const err = error as UnauthorizedLikeError;
    console.error("Update business error:", error);
    const errorMessage =
      (isUnauthorizedError(error) ? "Unauthorized" : undefined) ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      "Failed to fetch dashboard information";
    return { error: errorMessage };
  }
}

export async function getBusinessSetupStatus(): Promise<
  ActionResult<ApiBusinessSetupStatus>
> {
  const endpoints = [
    "businesses/setup-status",
    "onboarding/setup-mira/status",
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await axios.get(endpoint);
      return {
        success: true,
        data: response.data as ApiBusinessSetupStatus,
      };
    } catch (error: unknown) {
      if (isUnauthorizedError(error)) {
        redirect("/login");
      }

      if (shouldTryNextEndpoint(error)) {
        continue;
      }

      const err = error as UnauthorizedLikeError;
      console.error("Get business setup status error:", error);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to fetch business setup status";
      return { error: errorMessage };
    }
  }

  return { error: "Failed to fetch business setup status" };
}

export async function getBusinessBillingSummary(): Promise<
  ActionResult<ApiBusinessBillingSummary>
> {
  try {
    const response = await axios.get("businesses/billing/summary");
    return {
      success: true,
      data: response.data as ApiBusinessBillingSummary,
    };
  } catch (error: unknown) {
    const err = error as UnauthorizedLikeError;
    console.error("Get business billing summary error:", error);
    const errorMessage =
      (isUnauthorizedError(error) ? "Unauthorized" : undefined) ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      "Failed to fetch business billing summary";
    return { error: errorMessage };
  }
}

export async function getBusinessBillingInvoiceDetail(
  invoiceId: string,
): Promise<ActionResult<ApiBusinessBillingInvoiceDetail>> {
  try {
    const response = await axios.get(`businesses/billing/invoices/${invoiceId}`);
    return {
      success: true,
      data: response.data as ApiBusinessBillingInvoiceDetail,
    };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      redirect("/login");
    }

    const err = error as UnauthorizedLikeError;
    console.error("Get business billing invoice detail error:", error);
    const errorMessage =
      err.response?.data?.message ||
      err.response?.data?.error ||
      "Failed to fetch business billing invoice";
    return { error: errorMessage };
  }
}
