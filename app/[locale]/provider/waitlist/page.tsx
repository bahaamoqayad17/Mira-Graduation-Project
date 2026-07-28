import { getBusinessCookieValue } from "@/lib/auth/business-context";
import {
  getProviderBusinesses,
  getProviderWaitlist,
  getProviderWaitlistSummary,
} from "@/actions/provider";
import { mapProviderWaitlistPageData } from "@/lib/provider/live-mappers";
import Client from "./client";

export default async function ProviderWaitlistPage() {
  const [businessesResult, summaryResult, waitlistResult, currentBusinessId] =
    await Promise.all([
      getProviderBusinesses(),
      getProviderWaitlistSummary(),
      getProviderWaitlist({ limit: 100, scope: "all_relevant" }),
      getBusinessCookieValue(),
    ]);

  const warning = [
    !businessesResult.success ? businessesResult.error : null,
    !summaryResult.success ? summaryResult.error : null,
    !waitlistResult.success ? waitlistResult.error : null,
  ]
    .filter(Boolean)
    .join(" ");

  const data =
    businessesResult.success && summaryResult.success && waitlistResult.success
      ? mapProviderWaitlistPageData({
          businesses: businessesResult.data,
          currentBusinessId,
          summary: summaryResult.data,
          items: waitlistResult.data.data,
          pagination: waitlistResult.data.pagination,
          warning: warning || undefined,
        })
      : mapProviderWaitlistPageData({
          businesses: businessesResult.success ? businessesResult.data : [],
          currentBusinessId,
          summary: summaryResult.success
            ? summaryResult.data
            : {
                stats: {
                  assignedWaiting: 0,
                  eligibleUnassigned: 0,
                  todayQueue: 0,
                  expectedRevenue: 0,
                },
              },
          items: waitlistResult.success ? waitlistResult.data.data : [],
          pagination: waitlistResult.success
            ? waitlistResult.data.pagination
            : undefined,
          warning:
            warning || "Live provider waitlist data is not available yet.",
        });

  return <Client data={data} />;
}
