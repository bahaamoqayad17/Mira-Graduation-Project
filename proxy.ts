import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  localeCookieMaxAge,
  localeCookieName,
  routing,
} from "./i18n/routing";

type JwtPayload = {
  exp?: number;
  role?: string;
  user?: {
    role?: string;
  };
};

const decodeJwtPayload = (token: string): JwtPayload | null => {
  try {
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return null;

    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "=",
    );
    const json = atob(padded);
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
};

const isExpired = (token: string) => {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  return payload.exp <= nowSec;
};

const getRoleFromToken = (token: string) => {
  const payload = decodeJwtPayload(token);
  return payload?.role ?? payload?.user?.role ?? null;
};

const isAdminRole = (role: string | null | undefined) =>
  typeof role === "string" &&
  ["admin", "super_admin", "superadmin"].includes(role.toLowerCase());

const handleI18nRouting = createMiddleware(routing);

const getPathLocale = (pathname: string) =>
  routing.locales.find(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const locale = getPathLocale(pathname);
  const response = handleI18nRouting(request);

  if (!locale) {
    return response;
  }

  response.cookies.set(localeCookieName, locale, {
    maxAge: localeCookieMaxAge,
    sameSite: "lax",
    path: "/",
  });

  const pathnameWithoutLocale =
    pathname.slice(locale.length + 1) || "/";
  const isDashboardPath =
    pathnameWithoutLocale === "/dashboard" ||
    pathnameWithoutLocale.startsWith("/dashboard/");
  const isAdminPath =
    pathnameWithoutLocale === "/admin" ||
    pathnameWithoutLocale.startsWith("/admin/");

  if (!isDashboardPath && !isAdminPath) {
    return response;
  }

  const token = request.cookies.get("session")?.value;

  if (!token || isExpired(token)) {
    const loginUrl = new URL(`/${locale}/login`, request.url);
    loginUrl.searchParams.set(
      "next",
      `${pathnameWithoutLocale}${request.nextUrl.search}`,
    );

    const redirectResponse = NextResponse.redirect(loginUrl);
    redirectResponse.cookies.set(localeCookieName, locale, {
      maxAge: localeCookieMaxAge,
      sameSite: "lax",
      path: "/",
    });
    redirectResponse.cookies.delete("session");
    redirectResponse.cookies.delete("business_id");
    return redirectResponse;
  }

  if (isAdminPath && !isAdminRole(getRoleFromToken(token))) {
    const loginUrl = new URL(`/${locale}/login`, request.url);
    loginUrl.searchParams.set(
      "next",
      `${pathnameWithoutLocale}${request.nextUrl.search}`,
    );

    const redirectResponse = NextResponse.redirect(loginUrl);
    redirectResponse.cookies.set(localeCookieName, locale, {
      maxAge: localeCookieMaxAge,
      sameSite: "lax",
      path: "/",
    });
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
