"use server";

import axios from "@/lib/axios";
import type { ProviderActionResult, ProviderBusinessOption } from "@/types/provider";
import {
  getProviderActionErrorMessage,
  normalizeProviderBusinesses,
} from "@/lib/provider/action-helpers";

export async function getProviderBusinesses(): Promise<
  ProviderActionResult<ProviderBusinessOption[]>
> {
  try {
    const response = await axios.get("provider/businesses");

    return {
      success: true,
      data: normalizeProviderBusinesses(response.data),
    };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider businesses",
      ),
    };
  }
}
