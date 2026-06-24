"use server";
import axios from "@/lib/axios";
import { cookies } from "next/headers";
import {
  ApiOnboardingPlansResponse,
  ApiOnboardingSubscriptionCheckoutResponse,
} from "@/types/onboarding";
import { ApiProfile } from "@/types/auth";
import { revalidateProfilePages } from "@/actions/revalidate";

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

const shouldTryNextEndpoint = (error: unknown) => {
  const status = asApiActionError(error).response?.status;
  return status === 404 || status === 405;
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

    const cookieStore = await cookies();
    cookieStore.set("session", response.data.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
      sameSite: "lax",
    });

    const businessId =
      typeof response.data?.business === "string"
        ? response.data.business
        : typeof response.data?.business?._id === "string"
          ? response.data.business._id
          : typeof response.data?.business?.id === "string"
            ? response.data.business.id
            : null;

    if (businessId) {
      cookieStore.set("business_id", businessId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
        sameSite: "lax",
      });
    } else {
      cookieStore.delete("business_id");
    }

    return { success: true, data: response.data };
  } catch (error) {
    console.log(error);
    return { error: "Failed to login" };
  }
}

export async function logout() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("session");
    cookieStore.delete("business_id");

    return { success: true };
  } catch (error) {
    console.log(error);
    return { error: "Failed to logout" };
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
    const cookieStore = await cookies();
    cookieStore.set("business_id", businessId.toString(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: "/",
      sameSite: "lax",
    });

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
    const response = await axios.get(`auth/profile`);
    return { success: true, data: response.data as ApiProfile };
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
