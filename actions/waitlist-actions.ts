"use server";

import axios from "@/lib/axios";
import type { ApiWaitlistEntry, AddToWaitlistInput } from "@/types/waitlist";
import { revalidateWaitlistPages } from "@/actions/revalidate";

// ---------------------------------------------------------------------------
// Get all waitlist entries
// GET /waitlist — admin, owner, manager, staff
// ---------------------------------------------------------------------------

export async function getWaitlist(): Promise<
  { success: true; data: ApiWaitlistEntry[] } | { error: string }
> {
  try {
    const response = await axios.get<ApiWaitlistEntry[]>("waitlist");
    const data = Array.isArray(response.data) ? response.data : [];
    return { success: true, data };
  } catch (error: unknown) {
    const err = error as {
      response?: { data?: { message?: string; error?: string } };
    };
    console.error("Get waitlist error:", error);
    const errorMessage =
      err.response?.data?.message ??
      err.response?.data?.error ??
      "Failed to fetch waitlist";
    return { error: errorMessage };
  }
}

// ---------------------------------------------------------------------------
// Add a person to the waitlist
// POST /waitlist — admin, owner, manager, staff
// ---------------------------------------------------------------------------

export async function addToWaitlist(
  payload: AddToWaitlistInput,
): Promise<{ success: true; data: ApiWaitlistEntry } | { error: string }> {
  try {
    const body: Record<string, string> = {
      customer: payload.customer,
      service: payload.service,
    };
    if (payload.provider != null && payload.provider !== "") {
      body.provider = payload.provider;
    }
    const response = await axios.post<ApiWaitlistEntry>("waitlist", body);
    revalidateWaitlistPages();
    return { success: true, data: response.data };
  } catch (error: unknown) {
    const err = error as {
      response?: { data?: { message?: string; error?: string } };
    };
    console.error("Add to waitlist error:", error);
    const errorMessage =
      err.response?.data?.message ??
      err.response?.data?.error ??
      "Failed to add to waitlist";
    return { error: errorMessage };
  }
}

// ---------------------------------------------------------------------------
// Update waitlist entry status
// PATCH /waitlist/:id/status — admin, owner, manager, staff
// ---------------------------------------------------------------------------

export async function updateWaitlistStatus(
  id: string,
  status: string,
): Promise<{ success: true; data: ApiWaitlistEntry } | { error: string }> {
  try {
    const response = await axios.patch<ApiWaitlistEntry>(
      `waitlist/${id}/status`,
      { status },
    );
    revalidateWaitlistPages();
    return { success: true, data: response.data };
  } catch (error: unknown) {
    const err = error as {
      response?: { data?: { message?: string; error?: string } };
    };
    console.error("Update waitlist status error:", error);
    const errorMessage =
      err.response?.data?.message ??
      err.response?.data?.error ??
      "Failed to update status";
    return { error: errorMessage };
  }
}

// ---------------------------------------------------------------------------
// Change waitlist entry order
// PATCH /waitlist/:id/order — admin, owner, manager, staff
// ---------------------------------------------------------------------------

export async function updateWaitlistOrder(
  id: string,
  order: number,
): Promise<{ success: true; data: ApiWaitlistEntry } | { error: string }> {
  try {
    const response = await axios.patch<ApiWaitlistEntry>(
      `waitlist/${id}/order`,
      { order },
    );
    revalidateWaitlistPages();
    return { success: true, data: response.data };
  } catch (error: unknown) {
    const err = error as {
      response?: { data?: { message?: string; error?: string } };
    };
    console.error("Update waitlist order error:", error);
    const errorMessage =
      err.response?.data?.message ??
      err.response?.data?.error ??
      "Failed to update order";
    return { error: errorMessage };
  }
}
