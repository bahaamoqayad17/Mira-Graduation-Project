"use server";

import axios from "@/lib/axios";
import type {
  ProviderActionResult,
  ProviderServicesResponse,
  ProviderServicesUpdateResponse,
} from "@/types/provider";
import { getProviderActionErrorMessage } from "@/lib/provider/action-helpers";

export async function getProviderServices(): Promise<
  ProviderActionResult<ProviderServicesResponse>
> {
  try {
    const response = await axios.get<ProviderServicesResponse>("provider/services");

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider services",
      ),
    };
  }
}

export async function updateProviderServices(data: {
  assignedServiceIds: string[];
}): Promise<ProviderActionResult<ProviderServicesUpdateResponse>> {
  try {
    const response = await axios.patch<ProviderServicesUpdateResponse>(
      "provider/services",
      data,
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to update provider services",
      ),
    };
  }
}
