import {
  getBusinessBillingSummary,
  getDashboardData,
} from "@/actions/business-actions";
import Client from "./client";
import { getTranslations } from "next-intl/server";

export default async function Dashboard() {
  const [result, billingSummaryResult] = await Promise.all([
    getDashboardData(),
    getBusinessBillingSummary(),
  ]);
  const t = await getTranslations("DashboardOverview.errors");

  if ("error" in result) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{t("failedToLoad")}</p>
        </div>
      </div>
    );
  }

  return (
    <Client
      data={result.data}
      billingSummary={
        "error" in billingSummaryResult ? null : billingSummaryResult.data
      }
    />
  );
}
