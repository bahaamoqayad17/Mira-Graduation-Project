import { cookies } from "next/headers";
import type { ApiAccess, ApiAccessMembership, ApiProfile } from "@/types/auth";

type AppAccessRole = "admin" | "owner" | "provider";

type ProfileResult =
  | { success: true; data: ApiProfile }
  | { success: false; error: string; skipped?: true };

const getApiBaseUrl = () => {
  const apiUrl = process.env.API_URL || "";
  return apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`;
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

const normalizeAccessRole = (value: unknown): AppAccessRole | null => {
  const normalized = pickString(value).toLowerCase();
  if (normalized === "admin") return "admin";
  if (normalized === "owner") return "owner";
  if (normalized === "provider") return "provider";
  return null;
};

const toAccessRoleList = (...values: unknown[]) => {
  const seen = new Set<AppAccessRole>();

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
      : pickString(record.rawMemberRole, record.role).toLowerCase() === "owner"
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

export async function getServerProfile(): Promise<ProfileResult> {
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;

  if (!session) {
    return { success: false, error: "No valid session found", skipped: true };
  }

  const payload = decodeJwtPayload(session);
  if (payload?.exp) {
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.exp <= nowSec) {
      return { success: false, error: "No valid session found", skipped: true };
    }
  }

  const response = await fetch(`${getApiBaseUrl()}auth/profile`, {
    method: "GET",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${session}`,
    },
  });

  if (!response.ok) {
    return {
      success: false,
      error: `Failed to fetch user profile (${response.status})`,
    };
  }

  const payloadJson = await response.json();
  return {
    success: true,
    data: normalizeProfile(payloadJson),
  };
}
