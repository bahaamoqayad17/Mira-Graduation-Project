import Client from "./client";
import { getConversations } from "@/actions/conversations-actions";
import type { ApiConversation } from "@/types/conversation";
import { getTranslations } from "next-intl/server";

export default async function ConversationsPage() {
  const result = await getConversations();
  const t = await getTranslations("DashboardConversations.errors");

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
    : (raw &&
      typeof raw === "object" &&
      Array.isArray((raw as { data?: unknown[] }).data)
      ? (raw as { data: ApiConversation[] }).data
      : []);
  const data = list as ApiConversation[];
  return <Client data={data} />;
}
