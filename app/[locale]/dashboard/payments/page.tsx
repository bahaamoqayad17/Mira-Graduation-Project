import { getPayments } from "@/actions/payment-actions";
import Client from "./client";
import { getTranslations } from "next-intl/server";

export default async function PaymentsPage() {
  const result = await getPayments();
  const t = await getTranslations("DashboardPayments.errors");

  if (result.error) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{t("failedToLoad")}</p>
        </div>
      </div>
    );
  }

  return <Client data={result.data} />;
}
