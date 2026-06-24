import Client from "./client";
import { getCustomers } from "@/actions/customer-actions";
import { getTranslations } from "next-intl/server";

export default async function CustomersPage() {
  const result = await getCustomers();
  const t = await getTranslations("DashboardCustomers.errors");

  if (result.error) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{t("failedToLoad")}</p>
        </div>
      </div>
    );
  }

  return <Client data={result.data || []} />;
}