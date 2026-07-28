import { redirect } from "next/navigation";
import { canAccessRoute, getDefaultAccessRoute } from "@/lib/auth/access";
import type { ApiProfile } from "@/types/auth";

type ProfileResult = {
  success?: boolean;
  data?: ApiProfile;
  error?: string;
  skipped?: true;
  isUnauthorized?: boolean;
};

const buildLocalizedPath = (locale: string, path: string) => {
  if (path.startsWith(`/${locale}`)) return path;
  if (path.startsWith("/")) return `/${locale}${path}`;
  return `/${locale}/${path}`;
};

const getLegacyRoleRoute = (role?: string) => {
  if (role === "admin") return "/admin";
  if (role === "owner") return "/dashboard";
  if (role === "provider") return "/provider";
  return null;
};

export const buildLoginRedirectPath = (locale: string, nextPath: string) => {
  const loginPath = buildLocalizedPath(locale, "/login");
  return `${loginPath}?next=${encodeURIComponent(nextPath)}`;
};

export const requireAccessForRoute = (
  profileResult: ProfileResult,
  locale: string,
  route: string,
) => {
  if (!profileResult.success || !profileResult.data) {
    redirect(buildLoginRedirectPath(locale, route));
  }

  const profile = profileResult.data;
  const canAccess = canAccessRoute(profile.access, route);
  const legacyRoleRoute = getLegacyRoleRoute(profile.role);

  if (!canAccess && legacyRoleRoute === route) {
    return profile;
  }

  if (!canAccess) {
    const accessFallbackRoute = getDefaultAccessRoute(profile.access);
    const fallbackRoute =
      accessFallbackRoute === route && legacyRoleRoute
        ? legacyRoleRoute
        : accessFallbackRoute;

    if (fallbackRoute === route) {
      redirect(buildLoginRedirectPath(locale, route));
    }

    redirect(buildLocalizedPath(locale, fallbackRoute));
  }

  return profile;
};
