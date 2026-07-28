"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminSearchPageData, AdminListQuery } from "@/types/admin";
import {
  asRecord,
  buildAdminQueryParams,
  getActionErrorMessage,
  toList,
} from "@/lib/admin/data";
import {
  mapSearchResult,
} from "./core-analytics";
export async function getAdminSearchPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminSearchPageData>> {
  try {
    const searchText = query?.search?.trim();

    if (!searchText) {
      return {
        success: true,
        data: {
          results: [],
          recentSearches: ["Mira Salon", "failed bookings", "Ahmad Khalil", "Stripe invoice"],
        },
      };
    }

    const response = await axios.get<unknown>("admin/search", {
      params: buildAdminQueryParams({ search: searchText }),
    });

    const record = asRecord(response.data) ?? {};
    const resultsPayload = asRecord(record.results);
    const results = resultsPayload
      ? Object.values(resultsPayload).flatMap((group) =>
          toList(group).map(mapSearchResult),
        )
      : toList(response.data).map(mapSearchResult);

    return {
      success: true,
      data: {
        results,
        recentSearches: ["Mira Salon", "failed bookings", "Ahmad Khalil", "Stripe invoice"],
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin search results"),
    };
  }
}



