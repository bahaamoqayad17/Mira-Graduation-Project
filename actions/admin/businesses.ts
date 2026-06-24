"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type {
  AdminBusinessesPageData,
  AdminBusinessDetailPageData,
  AdminListQuery,
} from "@/types/admin";
import {
  buildAdminQueryParams,
  formatDateTime,
  getActionErrorMessage,
  toList,
} from "@/lib/admin/data";
import {
  mapBusinessDetail,
  mapBusinessMetrics,
  mapBusinessUsageData,
  mapBusinessRow,
  type PaginatedResponse,
} from "./core";
export async function getAdminBusinessesPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminBusinessesPageData>> {
  try {
    const response = await axios.get<PaginatedResponse<unknown>>(
      "admin/businesses",
      {
        params: buildAdminQueryParams(query),
      },
    );
    return {
      success: true,
      data: {
        businesses: toList(response.data).map(mapBusinessRow),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin businesses"),
    };
  }
}

export async function getAdminBusinessDetailPageData(
  businessId: string,
): Promise<ActionResult<AdminBusinessDetailPageData>> {
  try {
    const detailResponse = await axios.get<unknown>(
      `admin/businesses/${businessId}`,
    );
    const [summaryResult, usageResult] = await Promise.allSettled([
      axios.get<unknown>(`admin/businesses/${businessId}/summary`),
      axios.get<unknown>(`admin/businesses/${businessId}/usage`),
    ]);

    const detailData = mapBusinessDetail(detailResponse.data, businessId);
    const summaryData =
      summaryResult.status === "fulfilled" ? summaryResult.value.data : null;
    const usageData =
      usageResult.status === "fulfilled" ? usageResult.value.data : null;
    const summaryRecord =
      summaryData && typeof summaryData === "object"
        ? (summaryData as Record<string, unknown>)
        : null;
    const summaryLastActivity =
      summaryRecord?.lastActivityAt &&
      typeof summaryRecord.lastActivityAt === "string"
        ? summaryRecord.lastActivityAt
        : null;

    return {
      success: true,
      data: {
        ...detailData,
        usage: usageData ? mapBusinessUsageData(usageData) : {
          periodLabel: "Current period",
          bookingsThisMonth: "0",
          confirmedBookingsThisMonth: "0",
          conversationsThisMonth: "0",
          messagesThisMonth: "0",
          aiTokensThisMonth: "0",
          aiCostThisMonth: "$0",
          providerSeatCharge: "$0",
          usageRevenueEstimate: "$0",
          totalEstimatedMonthlyRevenue: "$0",
          aiResolutionRate: "0%",
        },
        business: {
          ...detailData.business,
          lastActivity:
            detailData.business.lastActivity ||
            formatDateTime(summaryLastActivity),
        },
        metrics:
          summaryData || usageData
            ? mapBusinessMetrics(summaryData, usageData, detailResponse.data)
            : detailData.metrics,
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to fetch admin business detail",
      ),
    };
  }
}

export async function updateAdminBusinessMiraStatus(
  businessId: string,
  nextStatus: "active" | "paused",
): Promise<ActionResult<{ message: string; miraStatus: "active" | "paused" }>> {
  try {
    await axios.patch(
      `admin/businesses/${encodeURIComponent(businessId)}/mira-status`,
      {
        miraStatus: nextStatus,
      },
    );

    return {
      success: true,
      data: {
        message:
          nextStatus === "active"
            ? "MIRA resumed for business"
            : "MIRA paused for business",
        miraStatus: nextStatus,
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to update MIRA status"),
    };
  }
}
