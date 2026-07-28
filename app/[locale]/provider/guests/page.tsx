import { getBusinessCookieValue } from "@/lib/auth/business-context";
import {
  getProviderBusinesses,
  getProviderGuests,
  getProviderGuestsSummary,
} from "@/actions/provider";
import { mapProviderGuestsPageData } from "@/lib/provider/live-mappers";
import Client from "./client";

export default async function ProviderGuestsPage() {
  const [businessesResult, summaryResult, guestsResult, currentBusinessId] =
    await Promise.all([
      getProviderBusinesses(),
      getProviderGuestsSummary(),
      getProviderGuests({ limit: 100 }),
      getBusinessCookieValue(),
    ]);

  const warning = [
    !businessesResult.success ? businessesResult.error : null,
    !summaryResult.success ? summaryResult.error : null,
    !guestsResult.success ? guestsResult.error : null,
  ]
    .filter(Boolean)
    .join(" ");

  const data =
    businessesResult.success && summaryResult.success && guestsResult.success
      ? mapProviderGuestsPageData({
          businesses: businessesResult.data,
          currentBusinessId,
          summary: summaryResult.data,
          guests: guestsResult.data.data,
          pagination: guestsResult.data.pagination,
          warning: warning || undefined,
        })
      : mapProviderGuestsPageData({
          businesses: businessesResult.success ? businessesResult.data : [],
          currentBusinessId,
          summary: summaryResult.success ? summaryResult.data : { stats: {} },
          guests: guestsResult.success ? guestsResult.data.data : [],
          pagination: guestsResult.success ? guestsResult.data.pagination : undefined,
          warning: warning || "Live provider guests data is not available yet.",
        });

  return <Client data={data} />;
}
