"use server";
import axios from "@/lib/axios";
import { cookies } from "next/headers";
import {
  ApiOnboardingPlansResponse,
  ApiOnboardingSubscriptionCheckoutResponse,
} from "@/types/onboarding";
import {
  type ApiAccess,
  type ApiAccessMembership,
  type ApiLoginResponse,
  type ApiProfile,
} from "@/types/auth";
import { revalidateProfilePages } from "@/actions/revalidate";
import {
  getInitialBusinessIdFromAccess,
  hasBusinessAccess,
} from "@/lib/auth/access";
import {
  clearBusinessCookie,
  setBusinessCookie,
} from "@/lib/auth/business-context";
import { PROVIDER_MOCK_BUSINESS_COOKIE_NAME } from "@/lib/provider/mock-business-context";

interface ApiActionError {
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
  config?: {
    url?: string;
    method?: string;
    baseURL?: string;
    headers?: Record<string, string>;
  };
}

const asApiActionError = (error: unknown): ApiActionError => {
  if (typeof error === "object" && error !== null) {
    return error as ApiActionError;
  }
  return {};
};

const getActionErrorMessage = (error: unknown, fallback: string) => {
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

const decodeJwtPayload = (token: string) => {
  try {
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return null;

    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "=",
    );

    const payloadString = Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(payloadString) as { exp?: number };
  } catch {
    return null;
  }
};

const hasValidSessionCookie = async () => {
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;

  if (!session) {
    return false;
  }

  const payload = decodeJwtPayload(session);

  if (payload?.exp) {
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.exp <= nowSec) {
      return false;
    }
  }

  return true;
};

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

const pickBoolean = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "boolean") return value;
  }
  return false;
};

const normalizeAccessRole = (
  value: unknown,
): "admin" | "owner" | "provider" | null => {
  const normalized = pickString(value).toLowerCase();
  if (normalized === "admin") return "admin";
  if (normalized === "owner") return "owner";
  if (normalized === "provider") return "provider";
  return null;
};

const toAccessRoleList = (...values: unknown[]) => {
  const seen = new Set<"admin" | "owner" | "provider">();

  for (const value of values) {
    if (!Array.isArray(value)) continue;
    for (const item of value) {
      const normalized = normalizeAccessRole(item);
      if (normalized) seen.add(normalized);
    }
  }

  return Array.from(seen);
};

const normalizeMembership = (value: unknown): ApiAccessMembership | null => {
  const record = asRecord(value);
  if (!record) return null;

  const normalizedEffectiveRole = normalizeAccessRole(record.effectiveRole);
  const effectiveRole =
    normalizedEffectiveRole === "owner" ||
    normalizedEffectiveRole === "provider"
      ? normalizedEffectiveRole
      : pickString(record.rawMemberRole).toLowerCase() === "owner"
        ? "owner"
        : "provider";

  return {
    id: pickString(record.id, record._id),
    name: pickString(record.name) || "Business",
    email: pickString(record.email) || undefined,
    logoUrl: pickString(record.logoUrl) || undefined,
    status: pickString(record.status) || undefined,
    business_type:
      pickString(record.business_type, record.businessType) || undefined,
    memberId: pickString(record.memberId, record.membershipId) || undefined,
    effectiveRole,
    availableRoles: toAccessRoleList(record.availableRoles, [effectiveRole]),
    rawMemberRole: pickString(record.rawMemberRole, record.role) || undefined,
    permissions: Array.isArray(record.permissions)
      ? record.permissions.map((item) => pickString(item)).filter(Boolean)
      : [],
    isBookableProvider:
      typeof record.isBookableProvider === "boolean"
        ? record.isBookableProvider
        : undefined,
    providerDisplayName: pickString(record.providerDisplayName) || undefined,
    timezone: pickString(record.timezone) || undefined,
    currency: pickString(record.currency) || undefined,
  };
};

const uniqueMemberships = (memberships: ApiAccessMembership[]) => {
  const seen = new Set<string>();
  return memberships.filter((membership) => {
    if (!membership.id || seen.has(membership.id)) return false;
    seen.add(membership.id);
    return true;
  });
};

const normalizeAccess = (payload: unknown): ApiAccess => {
  const record = asRecord(payload) ?? {};
  const nestedAccess = asRecord(record.access) ?? {};

  const memberships = uniqueMemberships(
    [
      nestedAccess.memberships,
      nestedAccess.ownerBusinesses,
      nestedAccess.providerBusinesses,
      record.businesses,
    ]
      .flatMap((value) => (Array.isArray(value) ? value : []))
      .map((item) => normalizeMembership(item))
      .filter((item): item is ApiAccessMembership => Boolean(item?.id)),
  );

  const ownerBusinesses = uniqueMemberships(
    [
      nestedAccess.ownerBusinesses,
      memberships.filter(
        (membership) =>
          membership.effectiveRole === "owner" ||
          membership.availableRoles.includes("owner"),
      ),
    ]
      .flatMap((value) => (Array.isArray(value) ? value : []))
      .map((item) => normalizeMembership(item))
      .filter((item): item is ApiAccessMembership => Boolean(item?.id)),
  );

  const providerBusinesses = uniqueMemberships(
    [
      nestedAccess.providerBusinesses,
      memberships.filter(
        (membership) =>
          membership.effectiveRole === "provider" ||
          membership.availableRoles.includes("provider"),
      ),
    ]
      .flatMap((value) => (Array.isArray(value) ? value : []))
      .map((item) => normalizeMembership(item))
      .filter((item): item is ApiAccessMembership => Boolean(item?.id)),
  );

  const availableRoles = toAccessRoleList(nestedAccess.availableRoles, [
    ...(pickBoolean(nestedAccess.isSuperAdmin) ? ["admin"] : []),
    ...(ownerBusinesses.length > 0 ? ["owner"] : []),
    ...(providerBusinesses.length > 0 ? ["provider"] : []),
  ]);

  return {
    platformRole:
      normalizeAccessRole(nestedAccess.platformRole) === "admin" ||
      pickBoolean(nestedAccess.isSuperAdmin)
        ? "admin"
        : "user",
    isSuperAdmin: pickBoolean(nestedAccess.isSuperAdmin),
    availableRoles,
    defaultRole:
      normalizeAccessRole(nestedAccess.defaultRole) ||
      (availableRoles.includes("admin")
        ? "admin"
        : availableRoles.includes("owner")
          ? "owner"
          : availableRoles.includes("provider")
            ? "provider"
            : undefined),
    defaultRoute: pickString(nestedAccess.defaultRoute) || undefined,
    memberships,
    ownerBusinesses,
    providerBusinesses,
  };
};

const normalizeLoginResponse = (payload: unknown): ApiLoginResponse => {
  const profile = normalizeProfile(payload);
  const record = asRecord(payload) ?? {};
  const access = normalizeAccess(payload);

  return {
    access_token: pickString(record.access_token),
    user: profile.user,
    role: profile.role,
    business: profile.business,
    businesses: access.memberships,
    access,
  };
};

const normalizeProfile = (payload: unknown): ApiProfile => {
  const record = asRecord(payload) ?? {};
  const nestedUser = asRecord(record.user);
  const access = normalizeAccess(payload);

  const userId =
    pickString(nestedUser?._id, nestedUser?.id, record._id, record.id) || "";
  const role = pickString(record.role, nestedUser?.role) || "user";
  const status = pickString(record.status, nestedUser?.status) || "active";

  return {
    _id: pickString(record._id, record.id, userId) || userId,
    business:
      pickString(
        record.business,
        asRecord(record.business)?._id,
        asRecord(record.business)?.id,
      ) || null,
    businesses: access.memberships,
    permissions: Array.isArray(record.permissions)
      ? (record.permissions as string[])
      : [],
    role,
    status,
    access,
    createdAt: pickString(record.createdAt),
    updatedAt: pickString(record.updatedAt),
    lastLogin: pickString(record.lastLogin),
    isEmailVerified:
      typeof record.isEmailVerified === "boolean"
        ? record.isEmailVerified
        : typeof nestedUser?.isEmailVerified === "boolean"
          ? nestedUser.isEmailVerified
          : undefined,
    user: {
      _id: userId,
      name: pickString(nestedUser?.name, record.name) || "User",
      email: pickString(nestedUser?.email, record.email),
      mobile_number:
        pickString(nestedUser?.mobile_number, record.mobile_number) ||
        undefined,
      bio: pickString(nestedUser?.bio, record.bio) || undefined,
      role,
      status,
      isEmailVerified:
        typeof nestedUser?.isEmailVerified === "boolean"
          ? nestedUser.isEmailVerified
          : typeof record.isEmailVerified === "boolean"
            ? record.isEmailVerified
            : undefined,
      lastLogin:
        pickString(nestedUser?.lastLogin, record.lastLogin) || undefined,
      createdAt:
        pickString(nestedUser?.createdAt, record.createdAt) || undefined,
      updatedAt:
        pickString(nestedUser?.updatedAt, record.updatedAt) || undefined,
    },
  };
};

export async function register(data: {
  name: string;
  email: string;
  password: string;
  mobile_number?: string;
}) {
  try {
    const response = await axios.post(`auth/register`, data);
    console.log("Register response:", response.data);
    const cookieStore = await cookies();
    cookieStore.set("session", response.data.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
      sameSite: "lax",
    });

    return { success: true, data: response.data };
  } catch (error) {
    console.log(error);
    return { error: "Failed to register user" };
  }
}

export async function login(data: { email: string; password: string }) {
  try {
    const response = await axios.post(`auth/login`, data);
    const normalized = normalizeLoginResponse(response.data);

    const cookieStore = await cookies();
    cookieStore.set("session", normalized.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
      sameSite: "lax",
    });

    const businessId =
      getInitialBusinessIdFromAccess(normalized.access) ||
      (typeof normalized.business === "string" ? normalized.business : null);

    if (businessId) {
      await setBusinessCookie(businessId);
    } else {
      await clearBusinessCookie();
    }

    return { success: true, data: normalized };
  } catch (error) {
    console.log(error);
    return { error: "Failed to login" };
  }
}

export async function logout() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("session");
    cookieStore.delete(PROVIDER_MOCK_BUSINESS_COOKIE_NAME);
    await clearBusinessCookie();

    return { success: true };
  } catch (error) {
    console.log(error);
    return { error: "Failed to logout" };
  }
}

export async function setActiveBusinessContext(data: {
  businessId: string;
  role?: "owner" | "provider";
}) {
  try {
    const profileResult = await getProfile();

    if (!("success" in profileResult) || !profileResult.success) {
      return { error: "Failed to verify business access" };
    }

    const businessId = pickString(data.businessId);

    if (
      !businessId ||
      !hasBusinessAccess(profileResult.data.access, businessId, data.role)
    ) {
      return { error: "You do not have access to this business" };
    }

    await setBusinessCookie(businessId);

    return { success: true, businessId };
  } catch (error) {
    console.log(error);
    return { error: "Failed to update active business" };
  }
}

// OnBoarding Actions

export async function createBusiness(data: {
  name: string;
  business_type: string;
  description?: string;
  logoUrl?: string;
  mobile_number?: string;
  email?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  timezone?: string;
  currency?: string;
}) {
  try {
    console.log("Create business data:", data);

    const response = await axios.post(`businesses`, data);

    console.log("Business created:", response.data);

    // Extract business ID from response (MongoDB uses _id)
    const businessId =
      response.data._id || response.data.id || response.data.business_id;

    // Also store business ID in separate cookie as backup
    await setBusinessCookie(businessId.toString());

    console.log("Business ID added to user session and stored in cookie");

    return {
      success: true,
      data: response.data,
      businessId: businessId.toString(),
    };
  } catch (error: unknown) {
    const apiError = asApiActionError(error);
    console.error("Create business error:", error);

    // Log request config to debug auth header
    if (apiError.config) {
      console.log("[Create Business] Request config:", {
        url: apiError.config.url,
        method: apiError.config.method,
        baseURL: apiError.config.baseURL,
        headers: {
          Authorization: apiError.config.headers?.Authorization
            ? "Bearer ***"
            : "missing",
          "Content-Type": apiError.config.headers?.["Content-Type"],
        },
      });
    }

    // Log response if available
    if (apiError.response) {
      console.log("[Create Business] Response error:", {
        status: apiError.response.status,
        statusText: apiError.response.statusText,
        data: apiError.response.data,
      });
    }

    const errorMessage = getActionErrorMessage(
      error,
      "Failed to create business",
    );
    return { error: errorMessage };
  }
}

export async function updateAISettings(data: {
  greetingMessage?: string;
  fallbackMessage?: string;
  tone?: string;
  maxAdvanceBookingDays?: number;
  customPrompt?: string;
  openingHoursText?: string;
  bookingBufferMins?: number;
  cancellationPolicyText?: string;
  autoConfirmBookings?: boolean;
}) {
  try {
    const response = await axios.post(
      `businesses/onboarding/ai-settings`,
      data,
    );

    console.log("AI settings updated:", response.data);

    return { success: true, data: response.data };
  } catch (error: unknown) {
    const apiError = asApiActionError(error);
    console.error("Update AI settings error:", error);

    // Log response if available
    if (apiError.response) {
      console.log("[Update AI Settings] Response error:", {
        status: apiError.response.status,
        statusText: apiError.response.statusText,
        data: apiError.response.data,
      });
    }

    const errorMessage = getActionErrorMessage(
      error,
      "Failed to update AI settings",
    );
    return { error: errorMessage };
  }
}

export async function createStripeConnectAccount(return_link: string) {
  try {
    const response = await axios.post(`businesses/onboarding/stripe`, {
      return_link,
    });
    console.log("Stripe connect account created:", response.data);

    return { success: true, data: response.data.stripeAccount.onboardingUrl };
  } catch (error: unknown) {
    const apiError = asApiActionError(error);
    if (apiError.response) {
      console.log("[Create Stripe Connect Account] Response error:", {
        status: apiError.response.status,
        statusText: apiError.response.statusText,
        data: apiError.response.data,
      });
    }

    return {
      error: getActionErrorMessage(
        error,
        "Failed to create Stripe Connect account",
      ),
    };
  }
}

export async function createCalendarProvider(
  calendar_provider: string,
  square_id?: string,
  square_client?: string,
) {
  try {
    const response = await axios.post(
      `businesses/onboarding/calendar-provider`,
      { calendar_provider, square_id, square_client },
    );
    console.log("Calendar provider created:", response.data);

    return { success: true, data: response.data };
  } catch (error: unknown) {
    const apiError = asApiActionError(error);
    if (apiError.response) {
      console.log("[Create Stripe Connect Account] Response error:", {
        status: apiError.response.status,
        statusText: apiError.response.statusText,
        data: apiError.response.data,
      });
    }

    return {
      error: getActionErrorMessage(error, "Failed to create calendar provider"),
    };
  }
}

export async function connnectSquare(success_url: string, error_url: string) {
  try {
    const response = await axios.post(`businesses/onboarding/square/connect`, {
      success_url,
      error_url,
    });
    console.log("Square connected:", response.data);
    return { success: true, data: response.data.authorizationUrl || "" };
  } catch (error: unknown) {
    const apiError = asApiActionError(error);
    if (apiError.response) {
      console.log("[Connect Square] Response error:", {
        status: apiError.response.status,
        statusText: apiError.response.statusText,
        data: apiError.response.data,
      });
    }
  }
}

export async function getStripeStatus(return_link: string) {
  try {
    const response = await axios.post(`businesses/onboarding/stripe/status`, {
      return_link,
    });

    return { success: true, data: response.data.stripeAccount };
  } catch (error: unknown) {
    const apiError = asApiActionError(error);
    if (apiError.response) {
      console.log("[Create Stripe Connect Account] Response error:", {
        status: apiError.response.status,
        statusText: apiError.response.statusText,
        data: apiError.response.data,
      });
    }

    return {
      error: getActionErrorMessage(
        error,
        "Failed to create Stripe Connect account",
      ),
    };
  }
}

export async function getOnboardingPlans() {
  try {
    const response = await axios.get("businesses/onboarding/plans");
    return { success: true, data: response.data as ApiOnboardingPlansResponse };
  } catch (error: unknown) {
    console.log(error);
    return {
      error: getActionErrorMessage(error, "Failed to fetch available plans"),
    };
  }
}

export async function startOnboardingSubscriptionCheckout(data: {
  planId: string;
  success_url?: string;
  cancel_url?: string;
}) {
  try {
    const response = await axios.post(
      "businesses/onboarding/subscription",
      data,
    );
    return {
      success: true,
      data: response.data as ApiOnboardingSubscriptionCheckoutResponse,
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to start subscription checkout",
      ),
    };
  }
}

export async function getProfile() {
  try {
    const shouldRequestProfile = await hasValidSessionCookie();

    if (!shouldRequestProfile) {
      return {
        error: "No valid session found",
        skipped: true as const,
      };
    }

    const response = await axios.get(`auth/profile`);
    return { success: true, data: normalizeProfile(response.data) };
  } catch (error: unknown) {
    console.log(error);
    return {
      error: getActionErrorMessage(error, "Failed to fetch user profile"),
    };
  }
}

export async function changePassword(data: {
  current_password: string;
  new_password: string;
}) {
  try {
    const response = await axios.post(`auth/change-password`, data);
    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.log(error);
    return {
      error: getActionErrorMessage(error, "Failed to change password"),
    };
  }
}

export async function updateProfile(data: { name?: string; bio?: string }) {
  try {
    const payload = Object.fromEntries(
      Object.entries(data).filter(([, value]) => value != null && value !== ""),
    );
    const response = await axios.patch(`auth/profile`, payload);
    await revalidateProfilePages();
    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.log(error);
    return {
      error: getActionErrorMessage(error, "Failed to update profile"),
    };
  }
}
