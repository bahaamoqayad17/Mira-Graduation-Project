import { getAdminSettingsAdminUsersPageData } from "@/actions/admin";
import type { AdminSettingsAdminUsersPageData } from "@/types/admin";
import AdminUsersClient from "./client";

const fallbackData: AdminSettingsAdminUsersPageData = {
  metrics: [
    { label: "Active admins", value: "7", icon: "users" },
    { label: "Privileged roles", value: "3", icon: "shield" },
    { label: "Pending invites", value: "2", icon: "invites" },
  ],
  users: [
    { name: "Admin User", email: "admin@lucien.ai", role: "Super Admin", status: "active" },
    { name: "Sarah Support", email: "sarah@lucien.ai", role: "Support", status: "active" },
    { name: "Mike Billing", email: "mike@lucien.ai", role: "Billing", status: "active" },
  ],
};

export default async function AdminUsersPage() {
  const result = await getAdminSettingsAdminUsersPageData();
  const data = result.success ? result.data : fallbackData;

  return <AdminUsersClient metrics={data.metrics} users={data.users} />;
}

