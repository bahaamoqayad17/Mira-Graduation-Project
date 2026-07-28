import { isAxiosError } from "axios";
import type {
  AdminListQuery,
  AdminQueryValue,
  AdminSortDirection,
} from "@/types/admin";

type UnknownRecord = Record<string, unknown>;
type SearchParamInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

export interface ApiActionError {
  message?: string;
  response?: {
    status?: number;
    statusText?: string;
    data?:
      | {
          message?: string;
          error?: string;
        }
      | string;
  };
}

const isMeaningfulValue = (value: AdminQueryValue | undefined) => {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
};

export const asApiActionError = (error: unknown): ApiActionError => {
  if (isAxiosError(error)) {
    return error as ApiActionError;
  }

  if (typeof error === "object" && error !== null) {
    return error as ApiActionError;
  }

  return {};
};

export const getActionErrorMessage = (error: unknown, fallback: string) => {
  const parsed = asApiActionError(error);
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

export const asRecord = (value: unknown): UnknownRecord | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;

export const asArray = (value: unknown) => (Array.isArray(value) ? value : []);

export const pickString = (value: unknown, fallback = ""): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return fallback;
};

export const pickNumber = (value: unknown, fallback = 0): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

export const toList = <T>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[];
  const record = asRecord(payload);
  if (record && Array.isArray(record.data)) return record.data as T[];
  return [];
};

export const formatCurrency = (value: unknown) => {
  const amount = pickNumber(value, NaN);
  if (!Number.isFinite(amount)) return pickString(value, "$0");

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 1000 ? 0 : 2,
  }).format(amount);
};

export const formatCompactCurrency = (value: unknown) => {
  const amount = pickNumber(value, NaN);
  if (!Number.isFinite(amount)) return pickString(value, "$0");

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
};

export const formatPercent = (value: unknown) => {
  const amount = pickNumber(value, NaN);
  if (!Number.isFinite(amount)) return pickString(value, "0%");
  const normalized = amount <= 1 ? amount * 100 : amount;
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: normalized % 1 === 0 ? 0 : 1,
  }).format(normalized)}%`;
};

export const formatDateTime = (value: unknown) => {
  const raw = pickString(value);
  if (!raw) return "";

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

export const formatDate = (value: unknown) => {
  const raw = pickString(value);
  if (!raw) return "";

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

export const normalizeSortDirection = (
  value: unknown,
  fallback: AdminSortDirection = "desc",
): AdminSortDirection => {
  const candidate = pickString(value).toLowerCase();
  return candidate === "asc" ? "asc" : fallback;
};

const getSearchParamValue = (
  searchParams: SearchParamInput,
  key: string,
): string | string[] | undefined => {
  if (searchParams instanceof URLSearchParams) {
    const all = searchParams.getAll(key);
    if (all.length === 0) return undefined;
    return all.length === 1 ? all[0] : all;
  }

  return searchParams[key];
};

export const parseAdminListQuery = (
  searchParams?: SearchParamInput,
): AdminListQuery => {
  if (!searchParams) return {};

  const getString = (key: string) => {
    const value = getSearchParamValue(searchParams, key);
    return Array.isArray(value) ? value[0] : value;
  };

  const getNumber = (key: string) => {
    const value = getString(key);
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const sortDirectionValue = getString("sortDirection");

  const query: AdminListQuery = {
    page: getNumber("page"),
    limit: getNumber("limit"),
    search: getString("search"),
    sortBy: getString("sortBy"),
    sortDirection: sortDirectionValue
      ? normalizeSortDirection(sortDirectionValue)
      : undefined,
    from: getString("from"),
    to: getString("to"),
    status: getString("status"),
    flow: getString("flow"),
    channel: getString("channel"),
    source: getString("source"),
    phoneNumber: getString("phoneNumber"),
    businessId: getString("businessId"),
    providerId: getString("providerId"),
    customerId: getString("customerId"),
    conversationId: getString("conversationId"),
    bookingId: getString("bookingId"),
  };

  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== ""),
  ) as AdminListQuery;
};

export const buildAdminQueryParams = (
  query?: AdminListQuery,
): URLSearchParams | undefined => {
  if (!query) return undefined;

  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (!isMeaningfulValue(value)) return;

    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, String(item)));
      return;
    }

    params.set(key, String(value));
  });

  return params.toString() ? params : undefined;
};
