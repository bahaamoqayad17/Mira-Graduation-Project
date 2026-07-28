"use server";

import axios from "@/lib/axios";
import type {
  ProviderActionResult,
  ProviderWaitlistListResponse,
  ProviderWaitlistSummaryResponse,
} from "@/types/provider";
import { getProviderActionErrorMessage } from "@/lib/provider/action-helpers";

export async function getProviderWaitlistSummary(): Promise<
  ProviderActionResult<ProviderWaitlistSummaryResponse>
> {
  try {
    const response = await axios.get<ProviderWaitlistSummaryResponse>(
      "provider/waitlist/summary",
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider waitlist summary",
      ),
    };
  }
}

export async function getProviderWaitlist(query?: {
  status?: string;
  date?: string;
  scope?: "assigned" | "eligible_unassigned" | "all_relevant";
  page?: number;
  limit?: number;
}): Promise<ProviderActionResult<ProviderWaitlistListResponse>> {
  try {
    const response = await axios.get<ProviderWaitlistListResponse>(
      "provider/waitlist",
      {
        params: query,
      },
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider waitlist",
      ),
    };
  }
}
