import { getAdminSettingsPlansPageData } from "@/actions/admin";
import type { AdminSettingsPlansPageData } from "@/types/admin";
import AdminPlansClient from "./client";

const fallbackData: AdminSettingsPlansPageData = {
  metrics: [
    { label: "Active plans", value: "2", icon: "plans" },
    { label: "Custom contracts", value: "12", icon: "contracts" },
    { label: "Pricing-sensitive changes", value: "4", icon: "pricing" },
  ],
  plans: [
    {
      id: "mira_basic",
      name: "MIRA Basic",
      seatPrice: "$50 / provider seat",
      usagePrice: "$0.75 / confirmed booking",
      businesses: 204,
      state: "active",
    },
    {
      id: "trial",
      name: "Trial",
      seatPrice: "$0",
      usagePrice: "$0",
      businesses: 31,
      state: "active",
    },
    {
      id: "enterprise_custom",
      name: "Enterprise Custom",
      seatPrice: "Custom",
      usagePrice: "Contract-based",
      businesses: 12,
      state: "draft",
    },
  ],
};

export default async function AdminPlansPage() {
  const result = await getAdminSettingsPlansPageData();
  const data = result.success ? result.data : fallbackData;

  return <AdminPlansClient metrics={data.metrics} plans={data.plans} />;
}

