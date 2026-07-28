import { getAdminSettingsPageData } from "@/actions/admin";
import type { AdminSettingsPageData } from "@/types/admin";
import AdminSettingsClient from "./client";

const fallbackData: AdminSettingsPageData = {
  platform: {
    defaultLocale: "en",
    supportEmail: "support@textmira.com",
    defaultTimezone: "America/New_York",
    signupEnabled: true,
    adminSearchIndexing: true,
    telemetryCollection: true,
  },
  mira: {
    primaryModel: "gpt-4.1-mini",
    fallbackModel: "gpt-4o-mini",
    defaultTone: "Warm, attentive, professional",
    escalationThresholdPercent: 8,
    systemPromptBaseline:
      "MIRA should sound warm, clear, and hospitality-first while keeping booking intent efficient.",
    useFallbackModelAutomatically: true,
    allowEmojiUsage: false,
    logPromptDiffs: true,
  },
  business: {
    defaultBusinessStatus: "setup",
    trialLengthDays: 14,
    defaultSubscriptionCopy: "$50/provider seat + $0.75 per confirmed booking",
    postActivationChecklistNote:
      "Providers, services, and billing should be completed before live booking is considered ready.",
    requireSavedPaymentMethod: true,
    requireProviderForLiveBooking: true,
    allowDashboardAccessDuringSetup: true,
  },
  notifications: {
    criticalSupportTickets: true,
    failedBillingRetries: true,
    miraDegradationThreshold: true,
    supportEmail: "support@textmira.com",
    billingEmail: "billing@lucien.ai",
    securityEmail: "security@lucien.ai",
  },
  security: {
    requireMfaForAdmins: true,
    lockAfterRepeatedFailures: true,
    auditAllSettingsMutations: true,
    sessionDurationHours: 12,
    maxFailedLoginAttempts: 10,
    allowedAdminDomains: ["lucien.ai", "contractor.lucien.ai"],
  },
  maintenance: {
    bannerEnabled: false,
    bannerMessage:
      "Scheduled maintenance window tonight from 11:00 PM to 11:30 PM UTC.",
    statusPageUrl: "https://status.lucien.ai",
    readOnlyDashboardMode: false,
    pauseOutboundMessaging: false,
    pauseSetupActivations: false,
  },
};

export default async function AdminSettingsPage() {
  const result = await getAdminSettingsPageData();
  const initialData = result.success ? result.data : fallbackData;

  return <AdminSettingsClient initialData={initialData} />;
}

