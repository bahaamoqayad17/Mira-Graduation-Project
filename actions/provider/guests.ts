"use server";

import axios from "@/lib/axios";
import type {
  ProviderActionResult,
  ProviderGuestListResponse,
  ProviderGuestsSummaryResponse,
} from "@/types/provider";
import { getProviderActionErrorMessage } from "@/lib/provider/action-helpers";

export async function getProviderGuestsSummary(): Promise<
  ProviderActionResult<ProviderGuestsSummaryResponse>
> {
  try {
    const response = await axios.get<ProviderGuestsSummaryResponse>(
      "provider/guests/summary",
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider guests summary",
      ),
    };
  }
}

export async function getProviderGuests(query?: {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}): Promise<ProviderActionResult<ProviderGuestListResponse>> {
  try {
    const response = await axios.get<ProviderGuestListResponse>("provider/guests", {
      params: query,
    });

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider guests",
      ),
    };
  }
}
