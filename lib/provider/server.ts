import { cookies } from "next/headers";
import {
  getProviderBookings,
  getProviderBusiness,
  getProviderConversations,
  getProviderCustomers,
  getProviderNotifications,
  getProviderServices,
  getProviderWaitlist,
  providerBusinesses,
  providerPerformanceHighlights,
  providerProfile,
  providerScheduleTemplates,
  type ProviderLayoutData,
  type ProviderPageData,
} from "@/lib/provider/mock-data";
import {
  PROVIDER_MOCK_BUSINESS_COOKIE_NAME,
} from "@/lib/provider/mock-business-context";

async function getSelectedBusinessIdFromCookie() {
  const cookieStore = await cookies();
  const candidate =
    cookieStore.get(PROVIDER_MOCK_BUSINESS_COOKIE_NAME)?.value;
  if (
    candidate &&
    providerBusinesses.some((business) => business.id === candidate)
  ) {
    return candidate;
  }
  return providerBusinesses[0].id;
}

export async function getProviderLayoutData(): Promise<ProviderLayoutData> {
  const selectedBusinessId = await getSelectedBusinessIdFromCookie();
  const selectedBusiness = getProviderBusiness(selectedBusinessId);

  return {
    profile: providerProfile,
    businesses: providerBusinesses,
    selectedBusinessId,
    selectedBusiness,
  };
}

export async function getProviderPageData(): Promise<ProviderPageData> {
  const layoutData = await getProviderLayoutData();

  return {
    ...layoutData,
    bookings: getProviderBookings(layoutData.selectedBusinessId),
    conversations: getProviderConversations(layoutData.selectedBusinessId),
    customers: getProviderCustomers(layoutData.selectedBusinessId),
    services: getProviderServices(layoutData.selectedBusinessId),
    notifications: getProviderNotifications(layoutData.selectedBusinessId),
    waitlist: getProviderWaitlist(layoutData.selectedBusinessId),
    schedule: providerScheduleTemplates,
    performanceHighlights: providerPerformanceHighlights,
  };
}
