import {
  getBusinessBillingSummary,
  getBusinessSetupStatus,
  getDashboardData,
} from "@/actions/business-actions";
import Client from "./client";
import { getTranslations } from "next-intl/server";

export default async function Dashboard() {
  const [result, setupStatusResult, billingSummaryResult] = await Promise.all([
    getDashboardData(),
    getBusinessSetupStatus(),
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
      setupStatus={"error" in setupStatusResult ? null : setupStatusResult.data}
      billingSummary={
        "error" in billingSummaryResult ? null : billingSummaryResult.data
      }
    />
  );
}
