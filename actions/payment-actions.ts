"use server";

import axios from "@/lib/axios";
import { getActionErrorMessage } from "@/lib/admin/data";

export async function getPayments() {
  try {
    const response = await axios.get(`payments`);
    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Get payments error:", error);
    const errorMessage = getActionErrorMessage(error, "Failed to fetch payments");
    return { error: errorMessage };
  }
}
