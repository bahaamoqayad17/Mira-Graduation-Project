import { getAdminSettingsAiPageData } from "@/actions/admin";
import type { AdminSettingsAiPageData } from "@/types/admin";
import AdminAiSettingsClient from "./client";

const fallbackData: AdminSettingsAiPageData = {
  primaryModel: "gpt-4.1-mini",
  fallbackModel: "gpt-4o-mini",
  defaultTone: "Warm, attentive, professional",
  systemPromptBaseline:
    "MIRA should sound natural, welcoming, and confident while protecting booking accuracy and business hospitality.",
  promptVersions: [
    { version: "v3.2.0", status: "active", rollout: "100%", quality: "94.2%" },
    { version: "v3.1.8", status: "rollback-ready", rollout: "0%", quality: "93.7%" },
    { version: "v3.1.5", status: "archived", rollout: "0%", quality: "92.9%" },
  ],
};

export default async function AdminAiSettingsPage() {
  const result = await getAdminSettingsAiPageData();
  const initialData = result.success ? result.data : fallbackData;

  return <AdminAiSettingsClient initialData={initialData} />;
}

