"use server";

import axios from "@/lib/axios";
import type { ApiDaySchedule } from "@/types/availability";
import type {
  ProviderActionResult,
  ProviderAvailabilityResponse,
} from "@/types/provider";
import { getProviderActionErrorMessage } from "@/lib/provider/action-helpers";

export async function getProviderAvailability(): Promise<
  ProviderActionResult<ProviderAvailabilityResponse>
> {
  try {
    const response = await axios.get<ProviderAvailabilityResponse>(
      "provider/availability",
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider availability",
      ),
    };
  }
}

export async function updateProviderAvailability(data: {
  weekly: ApiDaySchedule[];
}): Promise<ProviderActionResult<ProviderAvailabilityResponse>> {
  try {
    const response = await axios.patch<ProviderAvailabilityResponse>(
      "provider/availability",
      {
        weekly: data.weekly,
      },
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to update provider availability",
      ),
    };
  }
}
