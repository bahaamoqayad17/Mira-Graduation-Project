"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminSupportPageData, AdminSupportDetailPageData, AdminListQuery } from "@/types/admin";
import {
  asRecord,
  buildAdminQueryParams,
  getActionErrorMessage,
  pickNumber,
  toList,
} from "@/lib/admin/data";
import {
  mapSupportTicketDetail,
  mapSupportTicketRow,
  type PaginatedResponse,
} from "./core";
export async function getAdminSupportPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminSupportPageData>> {
  try {
    const [ticketsResponse, summaryResponse] = await Promise.all([
      axios.get<PaginatedResponse<unknown>>("admin/support/tickets", {
        params: buildAdminQueryParams(query),
      }),
      axios.get<Record<string, unknown>>("admin/support/summary"),
    ]);

    const tickets = toList(ticketsResponse.data).map(mapSupportTicketRow);
    const summary = asRecord(summaryResponse.data) ?? {};

    return {
      success: true,
      data: {
        tickets,
        summary: {
          open: pickNumber(summary.openTickets, 0),
          inProgress: pickNumber(
            summary.ticketsUnderReview ?? summary.reviewingTickets,
            0,
          ),
          urgent: pickNumber(summary.criticalTickets ?? summary.urgentTickets, 0),
          resolved: pickNumber(summary.resolvedTickets, 0),
        },
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin support"),
    };
  }
}

export async function getAdminSupportDetailPageData(
  ticketId: string,
): Promise<ActionResult<AdminSupportDetailPageData>> {
  try {
    const response = await axios.get<unknown>(`admin/support/tickets/${ticketId}`);
    return {
      success: true,
      data: {
        ticket: mapSupportTicketDetail(response.data, ticketId),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to fetch admin support detail",
      ),
    };
  }
}



