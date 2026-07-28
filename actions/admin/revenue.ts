"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminRevenuePageData } from "@/types/admin";
import {
  getActionErrorMessage,
} from "@/lib/admin/data";
import {
  mapRevenuePageData,
} from "./core-analytics";
export async function getAdminRevenuePageData(): Promise<
  ActionResult<AdminRevenuePageData>
> {
  try {
    const [summaryResponse, mrrResponse, plansResponse, businessesResponse] =
      await Promise.all([
        axios.get<unknown>("admin/revenue/summary"),
        axios.get<unknown>("admin/revenue/mrr"),
        axios.get<unknown>("admin/revenue/plans"),
        axios.get<unknown>("admin/revenue/businesses"),
      ]);

    return {
      success: true,
      data: mapRevenuePageData({
        summary: summaryResponse.data,
        mrr: mrrResponse.data,
        plans: plansResponse.data,
        businesses: businessesResponse.data,
      }),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin revenue"),
    };
  }
}



