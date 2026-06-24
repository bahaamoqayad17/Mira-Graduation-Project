import { getAdminSettingsTemplatesPageData } from "@/actions/admin";
import type { AdminSettingsTemplatesPageData } from "@/types/admin";
import AdminTemplatesClient from "./client";

const fallbackData: AdminSettingsTemplatesPageData = {
  metrics: [
    { label: "Active templates", value: "24", icon: "active" },
    { label: "Needs review", value: "3", icon: "review" },
    { label: "Editable surfaces", value: "SMS + Email", icon: "surfaces" },
  ],
  templates: [
    {
      name: "Booking confirmation",
      channel: "SMS",
      variables: ["guest_name", "service_name", "start_time"],
      updatedBy: "Sarah Chen",
    },
    {
      name: "Waitlist fill",
      channel: "SMS",
      variables: ["guest_name", "slot_time", "provider_name"],
      updatedBy: "Alex Rivera",
    },
    {
      name: "Payment failure notice",
      channel: "Email",
      variables: ["business_name", "invoice_total", "billing_link"],
      updatedBy: "Mike Johnson",
    },
  ],
};

export default async function AdminTemplatesPage() {
  const result = await getAdminSettingsTemplatesPageData();
  const data = result.success ? result.data : fallbackData;

  return <AdminTemplatesClient data={data} />;
}

