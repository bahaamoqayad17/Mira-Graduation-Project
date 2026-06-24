"use server";

import { revalidatePath } from "next/cache";

const revalidateMany = (paths: string[]) => {
  for (const path of paths) {
    revalidatePath(path);
  }
};

export const revalidateDashboardOverview = async () => {
  revalidatePath("/dashboard");
};

export const revalidateDashboardLayout = async () => {
  revalidatePath("/dashboard", "layout");
};

export const revalidateServicesPages = async () => {
  revalidateMany([
    "/dashboard",
    "/dashboard/services",
    "/dashboard/bookings",
    "/dashboard/waitlist",
  ]);
  revalidatePath("/dashboard", "layout");
};

export const revalidateCustomersPages = async () => {
  revalidateMany([
    "/dashboard/customers",
    "/dashboard/bookings",
    "/dashboard/waitlist",
    "/dashboard/conversations",
  ]);
};

export const revalidateBookingsPages = async () => {
  revalidateMany(["/dashboard/bookings", "/dashboard"]);
};

export const revalidateAvailabilityPages = async () => {
  revalidateMany([
    "/dashboard",
    "/dashboard/availability",
    "/dashboard/bookings",
  ]);
  revalidatePath("/dashboard", "layout");
};

export const revalidateSettingsPages = async () => {
  revalidateMany(["/dashboard/settings", "/dashboard"]);
};

export const revalidateTeamPages = async () => {
  revalidateMany([
    "/dashboard",
    "/dashboard/team",
    "/dashboard/bookings",
    "/dashboard/waitlist",
  ]);
  revalidatePath("/dashboard", "layout");
};

export const revalidateWaitlistPages = async () => {
  revalidateMany(["/dashboard/waitlist", "/dashboard"]);
};

export const revalidateConversationsPages = async () => {
  revalidateMany(["/dashboard/conversations", "/dashboard"]);
};

export const revalidateAiTrainingPages = async () => {
  revalidatePath("/dashboard/ai-training");
};

export const revalidateProfilePages = async () => {
  revalidateMany(["/dashboard/profile"]);
};

export const revalidateSupportTicketPages = async () => {
  revalidatePath("/dashboard/support-tickets");
};
