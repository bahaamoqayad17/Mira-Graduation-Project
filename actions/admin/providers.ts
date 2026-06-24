"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type {
  AdminProvidersPageData,
  AdminProviderDetailPageData,
  AdminListQuery,
} from "@/types/admin";
import {
  buildAdminQueryParams,
  formatPercent,
  getActionErrorMessage,
  toList,
} from "@/lib/admin/data";
import {
  mapProviderDetail,
  mapProviderMetric,
  mapProviderRow,
  type PaginatedResponse,
} from "./core";
export async function getAdminProvidersPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminProvidersPageData>> {
  try {
    const response = await axios.get<PaginatedResponse<unknown>>(
      "admin/providers",
      {
        params: buildAdminQueryParams(query),
      },
    );

    const providers = toList(response.data).map(mapProviderRow);
    const activeCount = providers.filter(
      (provider) => provider.status === "active",
    ).length;
    const totalBookings = providers.reduce(
      (sum, provider) => sum + provider.bookings,
      0,
    );
    const averageRating =
      providers.length > 0
        ? (
            providers.reduce(
              (sum, provider) =>
                sum + Number.parseFloat(provider.rating || "0"),
              0,
            ) / providers.length
          ).toFixed(1)
        : "0.0";

    return {
      success: true,
      data: {
        metrics: [
          mapProviderMetric(
            "total",
            new Intl.NumberFormat("en-US").format(providers.length),
          ),
          mapProviderMetric(
            "active",
            new Intl.NumberFormat("en-US").format(activeCount),
            providers.length > 0
              ? formatPercent(activeCount / providers.length)
              : "",
          ),
          mapProviderMetric(
            "bookings",
            new Intl.NumberFormat("en-US").format(totalBookings),
          ),
          mapProviderMetric("rating", averageRating),
        ],
        providers,
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin providers"),
    };
  }
}

export async function getAdminProviderDetailPageData(
  providerId: string,
): Promise<ActionResult<AdminProviderDetailPageData>> {
  try {
    const response = await axios.get<unknown>(`admin/providers/${providerId}`);
    return {
      success: true,
      data: mapProviderDetail(response.data, providerId),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to fetch admin provider detail",
      ),
    };
  }
}
