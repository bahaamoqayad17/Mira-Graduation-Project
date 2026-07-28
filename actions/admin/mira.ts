"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminMiraSummaryPageData } from "@/types/admin";
import {
  getActionErrorMessage,
} from "@/lib/admin/data";
import {
  mapMiraSummaryData,
} from "./core-analytics";
export async function getAdminMiraSummaryPageData(): Promise<
  ActionResult<AdminMiraSummaryPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/mira/summary");
    return {
      success: true,
      data: mapMiraSummaryData(response.data),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin MIRA summary"),
    };
  }
}



