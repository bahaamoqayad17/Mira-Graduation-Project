"use server";

import axios from "@/lib/axios";
import { revalidateBookingsPages } from "@/actions/revalidate";
import { getActionErrorMessage } from "@/lib/admin/data";
import {
  ApiBooking,
  ApiAvailabilityResponse,
  ApiProvidersResponse,
  BookingFormData,
} from "@/types/booking";

type CreateBookingPayload = {
  customer: string;
  startAt: string;
  source: "dashboard";
  service?: string;
  services?: string[];
  provider?: string;
  notes?: string;
};

// Get All Bookings
export async function getBookings(date?: string) {
  try {
    const url = date ? `bookings?date=${date}` : `bookings`;
    const response = await axios.get(url);
    return { success: true, data: response.data as ApiBooking[] };
  } catch (error: unknown) {
    console.error("Get bookings error:", error);
    const errorMessage = getActionErrorMessage(error, "Failed to fetch bookings");
    return { error: errorMessage };
  }
}

// Get Booking by ID
export async function getBookingById(id: string) {
  try {
    const response = await axios.get(`bookings/${id}`);
    return { success: true, data: response.data as ApiBooking };
  } catch (error: unknown) {
    console.error("Get booking error:", error);
    const errorMessage = getActionErrorMessage(error, "Failed to fetch booking");
    return { error: errorMessage };
  }
}

// Create Booking
export async function createBooking(data: BookingFormData) {
  try {
    // Convert date and time to ISO datetime
    const startDateTime = new Date(`${data.date}T${data.time}:00`);

    const payload: CreateBookingPayload = {
      customer: data.customerId,
      startAt: startDateTime.toISOString(),
      source: "dashboard",
    };

    // Support both single service and multiple services
    if (data.serviceIds && data.serviceIds.length > 0) {
      if (data.serviceIds.length > 2) {
        return { error: "Maximum 2 services allowed" };
      }
      payload.services = data.serviceIds;
    } else if (data.serviceId) {
      payload.service = data.serviceId;
    } else {
      return { error: "Either service or services array is required" };
    }

    // Provider: "any" or specific provider ID
    payload.provider = data.providerId || "any";

    if (data.notes) {
      payload.notes = data.notes;
    }

    const response = await axios.post(`bookings`, payload);
    revalidateBookingsPages();

    // API returns array for multiple services, single object for single service
    return { success: true, data: response.data as ApiBooking | ApiBooking[] };
  } catch (error: unknown) {
    console.error("Create booking error:", error);
    const errorMessage = getActionErrorMessage(error, "Failed to create booking");
    return { error: errorMessage };
  }
}

// Update Booking
export async function updateBooking(
  id: string,
  data: {
    startAt?: string;
    endAt?: string;
    status?:
      | "pending"
      | "confirmed"
      | "in_progress"
      | "completed"
      | "cancelled"
      | "no_show";
    notes?: string;
  },
) {
  try {
    const response = await axios.patch(`bookings/${id}`, data);
    revalidateBookingsPages();
    return { success: true, data: response.data as ApiBooking };
  } catch (error: unknown) {
    console.error("Update booking error:", error);
    const errorMessage = getActionErrorMessage(error, "Failed to update booking");
    return { error: errorMessage };
  }
}

// Check In Booking
export async function checkInBooking(id: string) {
  try {
    const response = await axios.patch(`bookings/${id}/check-in`, {});
    revalidateBookingsPages();
    return { success: true, data: response.data as ApiBooking };
  } catch (error: unknown) {
    console.error("Check in booking error:", error);
    const errorMessage = getActionErrorMessage(error, "Failed to check in booking");
    return { error: errorMessage };
  }
}

// Check Out Booking
export async function checkOutBooking(id: string) {
  try {
    const response = await axios.patch(`bookings/${id}/check-out`, {});
    revalidateBookingsPages();
    return { success: true, data: response.data as ApiBooking };
  } catch (error: unknown) {
    console.error("Check out booking error:", error);
    const errorMessage = getActionErrorMessage(error, "Failed to check out booking");
    return { error: errorMessage };
  }
}

// Delete Booking
export async function deleteBooking(id: string) {
  try {
    await axios.delete(`bookings/${id}`);
    revalidateBookingsPages();
    return { success: true };
  } catch (error: unknown) {
    console.error("Delete booking error:", error);
    const errorMessage = getActionErrorMessage(error, "Failed to delete booking");
    return { error: errorMessage };
  }
}

// Get Available Time Slots
export async function getAvailableSlots(
  date: string,
  serviceId?: string,
  serviceIds?: string[],
  providerId?: string,
) {
  try {
    const params = new URLSearchParams({ date });

    if (serviceIds && serviceIds.length > 0) {
      // Multiple services (max 2)
      if (serviceIds.length > 2) {
        return { error: "Maximum 2 services allowed" };
      }
      params.append("serviceIds", serviceIds.join(","));
    } else if (serviceId) {
      // Single service
      params.append("serviceId", serviceId);
    } else {
      return { error: "At least one service ID is required" };
    }

    if (providerId && providerId !== "any") {
      params.append("providerId", providerId);
    }

    const response = await axios.get(
      `bookings/availability?${params.toString()}`,
    );

    return { success: true, data: response.data as ApiAvailabilityResponse };
  } catch (error: unknown) {
    console.error("Get available slots error:", error);
    const errorMessage = getActionErrorMessage(
      error,
      "Failed to fetch available slots",
    );
    return { error: errorMessage };
  }
}

// Get Providers/Team Members
export async function getProviders(date?: string, serviceId?: string) {
  try {
    const params = new URLSearchParams();
    if (date) {
      params.append("date", date);
    }
    if (serviceId) {
      params.append("serviceId", serviceId);
    }
    const url = params.toString()
      ? `bookings/providers?${params.toString()}`
      : `bookings/providers`;
    const response = await axios.get(url);
    return { success: true, data: response.data as ApiProvidersResponse };
  } catch (error: unknown) {
    console.error("Get providers error:", error);
    const errorMessage = getActionErrorMessage(error, "Failed to fetch providers");
    return { error: errorMessage };
  }
}
