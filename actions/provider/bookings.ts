"use server";

import axios from "@/lib/axios";
import type {
  ProviderActionResult,
  ProviderBookingItem,
  ProviderBookingListResponse,
  ProviderBookingsSummaryResponse,
} from "@/types/provider";
import { getProviderActionErrorMessage } from "@/lib/provider/action-helpers";

export async function getProviderBookingsSummary(query?: {
  from?: string;
  to?: string;
  view?: "day" | "week" | "range";
}): Promise<ProviderActionResult<ProviderBookingsSummaryResponse>> {
  try {
    const response = await axios.get<ProviderBookingsSummaryResponse>(
      "provider/bookings/summary",
      {
        params: query,
      },
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider bookings summary",
      ),
    };
  }
}

export async function getProviderBookings(query?: {
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  search?: string;
}): Promise<ProviderActionResult<ProviderBookingListResponse>> {
  try {
    const response = await axios.get<ProviderBookingListResponse>(
      "provider/bookings",
      {
        params: query,
      },
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to fetch provider bookings",
      ),
    };
  }
}

export async function checkInProviderBooking(
  bookingId: string,
): Promise<ProviderActionResult<ProviderBookingItem>> {
  try {
    const response = await axios.patch<ProviderBookingItem>(
      `provider/bookings/${encodeURIComponent(bookingId)}/check-in`,
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to check in booking",
      ),
    };
  }
}

export async function checkOutProviderBooking(
  bookingId: string,
): Promise<ProviderActionResult<ProviderBookingItem>> {
  try {
    const response = await axios.patch<ProviderBookingItem>(
      `provider/bookings/${encodeURIComponent(bookingId)}/check-out`,
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getProviderActionErrorMessage(
        error,
        "Failed to check out booking",
      ),
    };
  }
}
