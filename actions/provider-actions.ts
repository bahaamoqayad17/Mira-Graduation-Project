"use server";

import {
  getProviderBusinesses as getProviderBusinessesAction,
} from "@/actions/provider/businesses";
import {
  getProviderDashboardOverview,
} from "@/actions/provider/overview";
import {
  getValidatedBusinessIdFromAccess,
} from "@/lib/auth/access";
import { getBusinessCookieValue } from "@/lib/auth/business-context";
import type { ApiProfile } from "@/types/auth";
import type {
  ProviderOverviewPageData,
  ProviderOverviewResponse,
  ProviderShellData,
  ProviderShellProfile,
} from "@/types/provider";

const getInitials = (name?: string) => {
  if (!name) return "PR";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
};

const normalizeProviderProfile = (
  profile: ApiProfile,
): ProviderShellProfile => ({
  id: profile.user._id || profile._id,
  name: profile.user.name || "Provider",
  email: profile.user.email || "",
  mobileNumber: profile.user.mobile_number || undefined,
  initials: getInitials(profile.user.name),
});

export async function getProviderBusinesses() {
  return getProviderBusinessesAction();
}

export async function getProviderShellData(
  profile: ApiProfile,
): Promise<ProviderShellData> {
  const businessesResult = await getProviderBusinesses();
  const businesses =
    "success" in businessesResult && businessesResult.success
      ? businessesResult.data
      : [];

  const validatedBusinessId = getValidatedBusinessIdFromAccess(
    profile.access,
    await getBusinessCookieValue(),
    "provider",
  );

  const selectedBusiness =
    businesses.find((business) => business.id === validatedBusinessId) ??
    businesses[0] ?? {
      id: validatedBusinessId || "",
      name: "Provider Business",
      businessId: validatedBusinessId || "",
      businessName: "Provider Business",
      timezone: "UTC",
      currency: "USD",
      memberId: "",
      memberRole: "provider",
      providerDisplayName: profile.user.name || "Provider",
      isBookableProvider: true,
      serviceCount: 0,
      status: "active",
      upcomingBookingsCount: 0,
      accentClass: "from-cyan-500/20 to-sky-500/10",
      roleLabel: "Provider",
      summaryLine: "No business context",
      headline: "Provider business context is not available yet",
    };

  return {
    profile: normalizeProviderProfile(profile),
    businesses,
    selectedBusinessId: selectedBusiness.id,
    selectedBusiness,
  };
}

export async function getProviderOverview(date?: string) {
  return getProviderDashboardOverview(date) as Promise<
    | { success: true; data: ProviderOverviewResponse }
    | { error: string }
  >;
}

export async function getProviderOverviewPageData(
  profile: ApiProfile,
  date?: string,
): Promise<ProviderOverviewPageData> {
  const [shellData, overviewResult] = await Promise.all([
    getProviderShellData(profile),
    getProviderOverview(date),
  ]);

  const overview =
    "success" in overviewResult && overviewResult.success
      ? overviewResult.data
      : {
          business: {
            id: shellData.selectedBusiness.id,
            name: shellData.selectedBusiness.name,
            timezone: shellData.selectedBusiness.timezone,
            currency: shellData.selectedBusiness.currency,
          },
          provider: {
            memberId: shellData.selectedBusiness.memberId,
            displayName:
              shellData.selectedBusiness.providerDisplayName ||
              shellData.profile.name,
          },
          stats: {
            appointmentsToday: 0,
            completedRevenueToday: 0,
            projectedRevenueToday: 0,
            openSlotsToday: 0,
            guestCount: 0,
            providerWaitlistCount: 0,
            unassignedEligibleWaitlistCount: 0,
          },
          todayCalendar: {
            businessHours: {
              open: "09:00",
              close: "18:00",
              enabled: true,
            },
            providerAvailability: {
              startTime: "09:00",
              endTime: "18:00",
              breaks: [],
            },
            bookings: [],
            openBlocks: [],
            closedBlocks: [],
          },
        };

  return {
    ...shellData,
    overview,
  };
}

