import { getAdminFeatureFlagsPageData } from "@/actions/admin";
import type { AdminFeatureFlagsPageData } from "@/types/admin";
import AdminFeatureFlagsClient from "./client";

const fallbackData: AdminFeatureFlagsPageData = {
  metrics: [
    { label: "Total flags", value: "18", icon: "total" },
    { label: "Audit-sensitive", value: "7", icon: "audit" },
    { label: "Emergency flags", value: "2", icon: "emergency" },
  ],
  flags: [
    {
      key: "ai_memory",
      name: "AI Memory",
      owner: "AI Platform",
      rollout: "100%",
      status: "active",
      auditSensitive: true,
      description: "Store customer preference memory for better repeat conversations.",
    },
    {
      key: "voice_booking_beta",
      name: "Voice Booking Beta",
      owner: "Growth",
      rollout: "10%",
      status: "beta",
      auditSensitive: false,
      description: "Expose voice-booking experiments to selected businesses.",
    },
    {
      key: "pause_outbound_messaging",
      name: "Pause Outbound Messaging",
      owner: "Operations",
      rollout: "0%",
      status: "inactive",
      auditSensitive: true,
      description: "Emergency switch for outbound message suspension during incidents.",
    },
  ],
};

export default async function AdminFeatureFlagsPage() {
  const result = await getAdminFeatureFlagsPageData();
  const data = result.success ? result.data : fallbackData;

  return <AdminFeatureFlagsClient metrics={data.metrics} flags={data.flags} />;
}

