import { getBusinessCookieValue } from "@/lib/auth/business-context";
import {
  getProviderAvailability,
  getProviderBusinesses,
} from "@/actions/provider";
import { mapProviderAvailabilityPageData } from "@/lib/provider/live-mappers";
import Client from "./client";

export default async function ProviderAvailabilityPage() {
  const [businessesResult, availabilityResult, currentBusinessId] =
    await Promise.all([
      getProviderBusinesses(),
      getProviderAvailability(),
      getBusinessCookieValue(),
    ]);

  const warning = [
    !businessesResult.success ? businessesResult.error : null,
    !availabilityResult.success ? availabilityResult.error : null,
  ]
    .filter(Boolean)
    .join(" ");

  const data =
    businessesResult.success && availabilityResult.success
      ? mapProviderAvailabilityPageData({
          businesses: businessesResult.data,
          currentBusinessId,
          availability: availabilityResult.data,
          warning: warning || undefined,
        })
      : mapProviderAvailabilityPageData({
          businesses: businessesResult.success ? businessesResult.data : [],
          currentBusinessId,
          availability: availabilityResult.success
            ? availabilityResult.data
            : { businessHours: [], providerAvailability: [] },
          warning: warning || "Live provider availability is not available yet.",
        });

  return <Client data={data} />;
}
