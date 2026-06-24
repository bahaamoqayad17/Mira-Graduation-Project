"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminWaitlistPageData, AdminWaitlistDetailPageData, AdminListQuery } from "@/types/admin";
import {
  asRecord,
  buildAdminQueryParams,
  formatCompactCurrency,
  formatPercent,
  getActionErrorMessage,
  pickNumber,
  pickString,
  toList,
} from "@/lib/admin/data";
import {
  mapWaitlistDetail,
  mapWaitlistRow,
  type PaginatedResponse,
} from "./core";
export async function getAdminWaitlistPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminWaitlistPageData>> {
  try {
    const params = buildAdminQueryParams(query);
    const [entriesResponse, summaryResponse] = await Promise.all([
      axios.get<PaginatedResponse<unknown>>("admin/waitlist", { params }),
      axios.get<unknown>("admin/waitlist/summary"),
    ]);

    const entries = toList(entriesResponse.data).map(mapWaitlistRow);
    const summary = asRecord(summaryResponse.data) ?? {};

    return {
      success: true,
      data: {
        metrics: [
          {
            labelKey: "active",
            value: new Intl.NumberFormat("en-US").format(
              pickNumber(summary.activeWaitlistEntries, entries.length),
            ),
            change: pickString(summary.activeWaitlistEntriesChange, ""),
          },
          {
            labelKey: "matched",
            value: new Intl.NumberFormat("en-US").format(
              pickNumber(summary.matchedEntries ?? summary.matchedWaitlistEntries, 0),
            ),
            change: pickString(summary.matchedEntriesChange, ""),
          },
          {
            labelKey: "conversion",
            value: formatPercent(summary.waitlistConversionRate),
            change: pickString(summary.waitlistConversionRateChange, ""),
          },
          {
            labelKey: "recovered",
            value: formatCompactCurrency(
              summary.recoveredRevenue ?? summary.revenueRecovered,
            ),
            change: pickString(summary.recoveredRevenueChange, ""),
          },
        ],
        entries,
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin waitlist"),
    };
  }
}

export async function getAdminWaitlistDetailPageData(
  waitlistId: string,
): Promise<ActionResult<AdminWaitlistDetailPageData>> {
  try {
    const response = await axios.get<unknown>(`admin/waitlist/${waitlistId}`);
    return {
      success: true,
      data: mapWaitlistDetail(response.data, waitlistId),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to fetch admin waitlist detail",
      ),
    };
  }
}



