import Client from "./client";
import { getWaitlist } from "@/actions/waitlist-actions";
import type { ApiWaitlistEntry } from "@/types/waitlist";
import { getTranslations } from "next-intl/server";

export default async function WaitlistPage() {
  const result = await getWaitlist();
  const t = await getTranslations("DashboardWaitlist.errors");

  if ("error" in result) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{t("failedToLoad")}</p>
        </div>
      </div>
    );
  }
  const raw = result.data;
  const list = Array.isArray(raw)
    ? raw
    : raw &&
        typeof raw === "object" &&
        Array.isArray((raw as { data?: unknown[] }).data)
      ? (raw as { data: ApiWaitlistEntry[] }).data
      : [];
  const data = list as ApiWaitlistEntry[];
  return <Client data={data} />;
}
