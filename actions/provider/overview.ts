"use server";

import axios from "@/lib/axios";
import type {
  ProviderActionResult,
  ProviderDashboardOverviewResponse,
} from "@/types/provider";
import { getProviderActionErrorMessage } from "@/lib/provider/action-helpers";

export async function getProviderDashboardOverview(date?: string): Promise<
  ProviderActionResult<ProviderDashboardOverviewResponse>
> {
  try {
    const response = await axios.get<ProviderDashboardOverviewResponse>(
      "provider/dashboard/overview",
      {
        params: date ? { date } : undefined,
      },
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider dashboard overview",
      ),
    };
  }
}
