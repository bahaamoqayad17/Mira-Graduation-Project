import { defineRouting } from "next-intl/routing";

export const localeCookieName = "NEXT_LOCALE";
export const localeCookieMaxAge = 60 * 60 * 24 * 365;

export const routing = defineRouting({
  locales: ["en", "ar", "es"],
  defaultLocale: "en",
  localePrefix: "always",
  localeCookie: {
    name: localeCookieName,
    maxAge: localeCookieMaxAge,
    sameSite: "lax",
    path: "/",
  },
});

export type Locale = (typeof routing.locales)[number];
