"use server";

import axios from "@/lib/axios";
import { ApiAvailability, ApiDaySchedule } from "@/types/availability";
import { revalidateAvailabilityPages } from "@/actions/revalidate";

// Get Availability
export async function getAvailability() {
  try {
    const response = await axios.get(`business/availability`);
    return { success: true, data: response.data as ApiAvailability };
  } catch (error: any) {
    console.error("Get availability error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to fetch availability";
    return { error: errorMessage };
  }
}

// Update Availability
export async function updateAvailability(data: { weekly: ApiDaySchedule[] }) {
  try {
    const response = await axios.patch(`business/availability`, {
      weekly: data.weekly,
    });
    revalidateAvailabilityPages();
    return { success: true, data: response.data as ApiAvailability };
  } catch (error: any) {
    console.error("Update availability error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to update availability";
    return { error: errorMessage };
  }
}
