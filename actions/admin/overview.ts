"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminOverviewPageData } from "@/types/admin";
import {
  getActionErrorMessage,
} from "@/lib/admin/data";
import {
  mapOverviewData,
} from "./core-analytics";
export async function getAdminOverviewPageData(): Promise<
  ActionResult<AdminOverviewPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/overview");
    return {
      success: true,
      data: mapOverviewData(response.data),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin overview"),
    };
  }
}



