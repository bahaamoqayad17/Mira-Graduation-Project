"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminLogsPageData, AdminListQuery } from "@/types/admin";
import {
  buildAdminQueryParams,
  getActionErrorMessage,
  toList,
} from "@/lib/admin/data";
import {
  mapAuditLogRow,
  type PaginatedResponse,
} from "./core";
export async function getAdminLogsPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminLogsPageData>> {
  try {
    const response = await axios.get<PaginatedResponse<unknown>>(
      "admin/audit-logs",
      {
        params: buildAdminQueryParams(query),
      },
    );
    return {
      success: true,
      data: {
        logs: toList(response.data).map(mapAuditLogRow),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin audit logs"),
    };
  }
}



