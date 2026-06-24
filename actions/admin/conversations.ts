"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminConversationsPageData, AdminConversationDetailPageData, AdminListQuery } from "@/types/admin";
import {
  buildAdminQueryParams,
  getActionErrorMessage,
  toList,
} from "@/lib/admin/data";
import {
  mapConversationDetail,
  mapConversationRow,
  type PaginatedResponse,
} from "./core";
export async function getAdminConversationsPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminConversationsPageData>> {
  try {
    const response = await axios.get<PaginatedResponse<unknown>>(
      "admin/conversations",
      {
        params: buildAdminQueryParams(query),
      },
    );

    return {
      success: true,
      data: {
        conversations: toList(response.data).map(mapConversationRow),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin conversations"),
    };
  }
}

export async function getAdminConversationDetailPageData(
  conversationId: string,
): Promise<ActionResult<AdminConversationDetailPageData>> {
  try {
    const response = await axios.get<unknown>(
      `admin/conversations/${conversationId}`,
    );
    return {
      success: true,
      data: {
        conversation: mapConversationDetail(response.data, conversationId),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to fetch admin conversation detail",
      ),
    };
  }
}



