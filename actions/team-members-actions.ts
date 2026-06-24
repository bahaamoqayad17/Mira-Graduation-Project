"use server";

import { isAxiosError } from "axios";
import axios from "@/lib/axios";
import type {
  CreateTeamMemberInput,
  UpdateTeamMemberInput,
  UpdateTeamMemberAvailabilityInput,
} from "@/types/team-member";
import { revalidateTeamPages } from "@/actions/revalidate";

type ApiErrorData = {
  message?: string;
  error?: string;
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) {
    const data = error.response?.data as ApiErrorData | undefined;
    return data?.message ?? data?.error ?? fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

export async function createTeamMember(data: CreateTeamMemberInput) {
  try {
    const response = await axios.post("team-members", data);
    revalidateTeamPages();
    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Create team member error:", error);
    const errorMessage = getErrorMessage(error, "Failed to create team member");
    return { error: errorMessage };
  }
}

export async function getTeamMembers() {
  try {
    const response = await axios.get("team-members");
    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Get team members error:", error);
    const errorMessage = getErrorMessage(error, "Failed to fetch team members");
    return { error: errorMessage };
  }
}

export async function getTeamMemberById(id: string) {
  try {
    const response = await axios.get(`team-members/${id}`);
    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Get team member error:", error);
    const errorMessage = getErrorMessage(error, "Failed to fetch team member");
    return { error: errorMessage };
  }
}

export async function updateTeamMember(
  id: string,
  data: UpdateTeamMemberInput,
) {
  try {
    const response = await axios.patch(`team-members/${id}`, data);
    revalidateTeamPages();
    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Update team member error:", error);
    const errorMessage = getErrorMessage(error, "Failed to update team member");
    return { error: errorMessage };
  }
}

export async function deleteTeamMember(id: string) {
  try {
    await axios.delete(`team-members/${id}`);
    revalidateTeamPages();
    return { success: true };
  } catch (error: unknown) {
    console.error("Delete team member error:", error);
    const errorMessage = getErrorMessage(error, "Failed to remove team member");
    return { error: errorMessage };
  }
}

// ---------------------------------------------------------------------------
// Availability
// ---------------------------------------------------------------------------

export async function getTeamMemberAvailability(id: string) {
  try {
    const response = await axios.get(`team-members/${id}/availability`);
    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Get team member availability error:", error);
    const errorMessage = getErrorMessage(error, "Failed to fetch availability");
    return { error: errorMessage };
  }
}

export async function updateTeamMemberAvailability(
  id: string,
  data: UpdateTeamMemberAvailabilityInput,
) {
  try {
    const response = await axios.patch(`team-members/${id}/availability`, data);
    revalidateTeamPages();
    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Update team member availability error:", error);
    const errorMessage = getErrorMessage(error, "Failed to update availability");
    return { error: errorMessage };
  }
}
