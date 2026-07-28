import { cookies } from "next/headers";

export const BUSINESS_COOKIE_NAME = "business_id";

const getBusinessCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 30,
  path: "/",
  sameSite: "lax" as const,
});

export const getBusinessCookieValue = async () => {
  const cookieStore = await cookies();
  return cookieStore.get(BUSINESS_COOKIE_NAME)?.value ?? null;
};

export const setBusinessCookie = async (businessId: string) => {
  const cookieStore = await cookies();
  cookieStore.set(BUSINESS_COOKIE_NAME, businessId, getBusinessCookieOptions());
};

export const clearBusinessCookie = async () => {
  const cookieStore = await cookies();
  cookieStore.delete(BUSINESS_COOKIE_NAME);
};
