import type { ApiAccess, AppAccessRole } from "@/types/auth";

const rolePriority: AppAccessRole[] = ["admin", "owner", "provider"];

const routeByRole: Record<AppAccessRole, string> = {
  admin: "/admin",
  owner: "/dashboard",
  provider: "/provider",
};

export const isSuperAdminAccess = (access?: ApiAccess | null) =>
  Boolean(access?.isSuperAdmin || access?.platformRole === "admin");

export const hasOwnerAccess = (access?: ApiAccess | null) =>
  Boolean(
    access?.availableRoles?.includes("owner") || access?.ownerBusinesses?.length,
  );

export const hasProviderAccess = (access?: ApiAccess | null) =>
  Boolean(
    access?.availableRoles?.includes("provider") ||
      access?.providerBusinesses?.length,
  );

export const hasAdminAccess = (access?: ApiAccess | null) =>
  Boolean(
    access?.availableRoles?.includes("admin") || isSuperAdminAccess(access),
  );

export const hasRoleAccess = (
  access: ApiAccess | null | undefined,
  role: AppAccessRole,
) => {
  if (role === "admin") return hasAdminAccess(access);
  if (role === "owner") return hasOwnerAccess(access);
  if (role === "provider") return hasProviderAccess(access);
  return false;
};

export const getPreferredAccessRole = (access?: ApiAccess | null) => {
  if (!access) return null;

  if (access.defaultRole && hasRoleAccess(access, access.defaultRole)) {
    return access.defaultRole;
  }

  return rolePriority.find((role) => hasRoleAccess(access, role)) || null;
};

export const getDefaultAccessRoute = (access?: ApiAccess | null) => {
  const role = getPreferredAccessRole(access);
  return role ? routeByRole[role] : "/dashboard";
};

export const canAccessRoute = (
  access: ApiAccess | null | undefined,
  route: string,
) => {
  if (!route.startsWith("/")) return false;
  if (route.startsWith("/admin")) return hasAdminAccess(access);
  if (route.startsWith("/dashboard")) return hasOwnerAccess(access);
  if (route.startsWith("/provider")) return hasProviderAccess(access);
  return true;
};

export const resolvePostLoginRoute = (
  access: ApiAccess | null | undefined,
  requestedPath?: string | null,
) => {
  if (requestedPath && canAccessRoute(access, requestedPath)) {
    return requestedPath;
  }

  return getDefaultAccessRoute(access);
};

export const getAccessibleBusinesses = (
  access: ApiAccess | null | undefined,
  preferredRole?: Extract<AppAccessRole, "owner" | "provider">,
) => {
  if (!access) return [];
  if (preferredRole === "owner") return access.ownerBusinesses || [];
  if (preferredRole === "provider") return access.providerBusinesses || [];
  return access.memberships || [];
};

export const hasBusinessAccess = (
  access: ApiAccess | null | undefined,
  businessId: string,
  preferredRole?: Extract<AppAccessRole, "owner" | "provider">,
) =>
  Boolean(
    businessId &&
      getAccessibleBusinesses(access, preferredRole).some(
        (membership) => membership.id === businessId,
      ),
  );

export const getInitialBusinessIdFromAccess = (
  access: ApiAccess | null | undefined,
  preferredRole?: Extract<AppAccessRole, "owner" | "provider">,
) => {
  if (!access || hasAdminAccess(access)) return null;

  if (preferredRole === "owner") {
    return access.ownerBusinesses?.[0]?.id || null;
  }

  if (preferredRole === "provider") {
    return access.providerBusinesses?.[0]?.id || null;
  }

  const role = getPreferredAccessRole(access);

  if (role === "owner") return access.ownerBusinesses?.[0]?.id || null;
  if (role === "provider") return access.providerBusinesses?.[0]?.id || null;

  return access.memberships?.[0]?.id || null;
};

export const getValidatedBusinessIdFromAccess = (
  access: ApiAccess | null | undefined,
  candidateBusinessId?: string | null,
  preferredRole?: Extract<AppAccessRole, "owner" | "provider">,
) => {
  if (
    candidateBusinessId &&
    hasBusinessAccess(access, candidateBusinessId, preferredRole)
  ) {
    return candidateBusinessId;
  }

  return getInitialBusinessIdFromAccess(access, preferredRole);
};
