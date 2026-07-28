import type { ProviderBusinessOption } from "@/types/provider";

type ProviderActionError = {
  message?: string;
  response?: {
    status?: number;
    data?:
      | {
          message?: string;
          error?: string;
        }
      | string;
  };
};

export const asProviderActionError = (error: unknown): ProviderActionError => {
  if (typeof error === "object" && error !== null) {
    return error as ProviderActionError;
  }
  return {};
};

export const getProviderActionErrorMessage = (
  error: unknown,
  fallback: string,
) => {
  const parsed = asProviderActionError(error);
  const responseData = parsed.response?.data;

  if (typeof responseData === "string" && responseData.trim()) {
    return responseData;
  }

  if (responseData && typeof responseData === "object") {
    if (responseData.message) return responseData.message;
    if (responseData.error) return responseData.error;
  }

  if (parsed.message) return parsed.message;
  return fallback;
};

const BUSINESS_ACCENTS = [
  "from-cyan-500/20 to-sky-500/10",
  "from-violet-500/20 to-fuchsia-500/10",
  "from-emerald-500/20 to-teal-500/10",
  "from-amber-500/20 to-orange-500/10",
] as const;

const asRecord = (value: unknown): Record<string, unknown> | null => {
  if (typeof value === "object" && value !== null) {
    return value as Record<string, unknown>;
  }
  return null;
};

const pickString = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) return trimmed;
    }
  }
  return "";
};

const pickNumber = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return 0;
};

const toRoleLabel = (memberRole: string, providerDisplayName: string) => {
  if (providerDisplayName) return providerDisplayName;
  const normalized = memberRole.replace(/_/g, " ").trim();
  if (!normalized) return "Provider";
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
};

export const normalizeProviderBusinessOption = (
  item: unknown,
  index: number,
): ProviderBusinessOption | null => {
  const record = asRecord(item);
  if (!record) return null;

  const id = pickString(record.businessId, record.id, record._id);
  if (!id) return null;

  const name = pickString(record.businessName, record.name) || "Business";
  const timezone = pickString(record.timezone) || "UTC";
  const currency = pickString(record.currency) || "USD";
  const memberRole = pickString(record.memberRole, record.role) || "provider";
  const providerDisplayName =
    pickString(record.providerDisplayName) || "Provider";
  const upcomingBookingsCount = pickNumber(record.upcomingBookingsCount);
  const serviceCount = pickNumber(record.serviceCount);
  const roleLabel = toRoleLabel(memberRole, providerDisplayName);

  return {
    id,
    name,
    businessId: id,
    businessName: name,
    timezone,
    currency,
    memberId: pickString(record.memberId),
    memberRole,
    providerDisplayName,
    isBookableProvider: Boolean(record.isBookableProvider),
    serviceCount,
    status: pickString(record.status) || "active",
    joinedAt: pickString(record.joinedAt) || undefined,
    upcomingBookingsCount,
    accentClass: BUSINESS_ACCENTS[index % BUSINESS_ACCENTS.length],
    roleLabel,
    summaryLine: `${timezone} - ${currency}`,
    headline:
      upcomingBookingsCount > 0
        ? `${upcomingBookingsCount} upcoming booking${upcomingBookingsCount === 1 ? "" : "s"} in this business`
        : "No upcoming bookings yet in this business",
  };
};

export const normalizeProviderBusinesses = (payload: unknown) => {
  const record = asRecord(payload) ?? {};
  const rawData = Array.isArray(record.data) ? record.data : [];
  return rawData
    .map((item, index) => normalizeProviderBusinessOption(item, index))
    .filter((item): item is ProviderBusinessOption => Boolean(item?.id));
};
