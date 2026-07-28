"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminMessagingPageData } from "@/types/admin";
import {
  getActionErrorMessage,
} from "@/lib/admin/data";
import {
  mapMessagingPageData,
} from "./core-analytics";
export async function getAdminMessagingPageData(): Promise<
  ActionResult<AdminMessagingPageData>
> {
  try {
    const [summaryResponse, businessesResponse, failuresResponse, costsResponse] =
      await Promise.all([
        axios.get<unknown>("admin/messaging/summary"),
        axios.get<unknown>("admin/messaging/businesses"),
        axios.get<unknown>("admin/messaging/failures"),
        axios.get<unknown>("admin/messaging/costs"),
      ]);

    return {
      success: true,
      data: mapMessagingPageData({
        summary: summaryResponse.data,
        businesses: businessesResponse.data,
        failures: failuresResponse.data,
        costs: costsResponse.data,
      }),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin messaging"),
    };
  }
}



