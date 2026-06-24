"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminBookingsPageData, AdminBookingDetailPageData, AdminListQuery, BookingMetric } from "@/types/admin";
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
  mapBooking,
  mapBookingDetail,
  type PaginatedResponse,
} from "./core";
export async function getAdminBookingsPageData(
  query?: AdminListQuery,
): Promise<
  ActionResult<AdminBookingsPageData>
> {
  try {
    const params = buildAdminQueryParams(query);
    const [bookingsResponse, summaryResponse] = await Promise.all([
      axios.get<PaginatedResponse<unknown>>("admin/bookings", { params }),
      axios.get<Record<string, unknown>>("admin/bookings/summary", { params }),
    ]);

    const bookings = toList(bookingsResponse.data).map(mapBooking);
    const summary = asRecord(summaryResponse.data) ?? {};

    const metrics: BookingMetric[] = [
      {
        labelKey: "total",
        value: new Intl.NumberFormat("en-US").format(
          pickNumber(summary.totalBookings, bookings.length),
        ),
        change: pickString(summary.totalBookingsChange, ""),
        icon: "calendar",
      },
      {
        labelKey: "successful",
        value: new Intl.NumberFormat("en-US").format(
          pickNumber(summary.successfulBookings),
        ),
        change: formatPercent(summary.successRate),
        icon: "check",
      },
      {
        labelKey: "failed",
        value: new Intl.NumberFormat("en-US").format(
          pickNumber(summary.failedBookings),
        ),
        change: pickString(summary.failedBookingsChange, ""),
        icon: "failed",
      },
      {
        labelKey: "conversion",
        value: formatPercent(summary.bookingConversionRate),
        change: pickString(summary.bookingConversionRateChange, ""),
        icon: "user",
      },
      {
        labelKey: "noShows",
        value: new Intl.NumberFormat("en-US").format(
          pickNumber(summary.noShowBookings),
        ),
        change: pickString(summary.noShowBookingsChange, ""),
        icon: "warning",
      },
      {
        labelKey: "revenue",
        value: formatCompactCurrency(summary.revenueFromBookings),
        change: pickString(summary.revenueFromBookingsChange, ""),
        icon: "revenue",
      },
    ];

    return { success: true, data: { bookings, metrics } };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin bookings"),
    };
  }
}

export async function getAdminBookingDetailPageData(
  bookingId: string,
): Promise<ActionResult<AdminBookingDetailPageData>> {
  try {
    const response = await axios.get<unknown>(`admin/bookings/${bookingId}`);
    return {
      success: true,
      data: {
        booking: mapBookingDetail(response.data),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to fetch admin booking detail",
      ),
    };
  }
}



