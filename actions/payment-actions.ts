"use server";

import axios from "@/lib/axios";

export async function getPayments() {
  try {
    const response = await axios.get(`payments`);
    return { success: true, data: response.data };
  } catch (error: any) {
    console.error("Get payments error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to fetch payments";
    return { error: errorMessage };
  }
}
