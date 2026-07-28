import { getBusinessCookieValue } from "@/lib/auth/business-context";
import {
  getProviderBusinesses,
  getProviderServices,
} from "@/actions/provider";
import { mapProviderServicesPageData } from "@/lib/provider/live-mappers";
import Client from "./client";

export default async function ProviderServicesPage() {
  const [businessesResult, servicesResult, currentBusinessId] = await Promise.all([
    getProviderBusinesses(),
    getProviderServices(),
    getBusinessCookieValue(),
  ]);

  const warning = [
    !businessesResult.success ? businessesResult.error : null,
    !servicesResult.success ? servicesResult.error : null,
  ]
    .filter(Boolean)
    .join(" ");

  const data =
    businessesResult.success && servicesResult.success
      ? mapProviderServicesPageData({
          businesses: businessesResult.data,
          currentBusinessId,
          services: servicesResult.data,
          warning: warning || undefined,
        })
      : mapProviderServicesPageData({
          businesses: businessesResult.success ? businessesResult.data : [],
          currentBusinessId,
          services: servicesResult.success
            ? servicesResult.data
            : { assignedServices: [], allBusinessServices: [], stats: {} },
          warning: warning || "Live provider services data is not available yet.",
        });

  return <Client data={data} />;
}
