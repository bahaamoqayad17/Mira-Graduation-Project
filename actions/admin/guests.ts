"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type {
  AdminGuestsPageData,
  AdminGuestDetailPageData,
  AdminListQuery,
} from "@/types/admin";
import {
  buildAdminQueryParams,
  formatPercent,
  getActionErrorMessage,
  toList,
} from "@/lib/admin/data";
import {
  mapGuestDetail,
  mapGuestMetric,
  mapGuestRow,
  type PaginatedResponse,
} from "./core";
export async function getAdminGuestsPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminGuestsPageData>> {
  try {
    const response = await axios.get<PaginatedResponse<unknown>>(
      "admin/guests",
      {
        params: buildAdminQueryParams(query),
      },
    );

    console.log("Fetched guests:", response.data);
    const guests = toList(response.data).map(mapGuestRow);
    const positiveCount = guests.filter(
      (guest) => guest.sentiment === "positive",
    ).length;
    const totalBookings = guests.reduce(
      (sum, guest) => sum + guest.bookings,
      0,
    );

    return {
      success: true,
      data: {
        metrics: [
          mapGuestMetric(
            "total",
            new Intl.NumberFormat("en-US").format(guests.length),
          ),
          mapGuestMetric(
            "returning",
            guests.length > 0
              ? formatPercent(positiveCount / guests.length)
              : "0%",
          ),
          mapGuestMetric(
            "bookings",
            new Intl.NumberFormat("en-US").format(totalBookings),
          ),
          mapGuestMetric(
            "feedback",
            new Intl.NumberFormat("en-US").format(
              guests.filter((guest) => guest.sentiment !== "neutral").length,
            ),
          ),
        ],
        guests,
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin guests"),
    };
  }
}

export async function getAdminGuestDetailPageData(
  customerId: string,
): Promise<ActionResult<AdminGuestDetailPageData>> {
  try {
    const response = await axios.get<unknown>(`admin/guests/${customerId}`);
    return {
      success: true,
      data: mapGuestDetail(response.data, customerId),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin guest detail"),
    };
  }
}
