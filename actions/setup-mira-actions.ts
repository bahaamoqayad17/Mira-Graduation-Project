"use server";

import { isAxiosError } from "axios";
import { cookies } from "next/headers";
import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type {
  SetupMiraActivateInput,
  SetupMiraActivateResponse,
  SetupMiraBillingSetupIntentInput,
  SetupMiraBillingSetupIntentResponse,
  SetupMiraBusinessInput,
  SetupMiraBusinessResponse,
  SetupMiraStatusResponse,
  SetupMiraUserInput,
  SetupMiraUserResponse,
} from "@/types/setup-mira";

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
}

const asApiActionError = (error: unknown): ApiActionError => {
  if (isAxiosError(error)) {
    return error as ApiActionError;
  }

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

const setAuthCookies = async (accessToken: string, businessId?: string) => {
  const cookieStore = await cookies();

  cookieStore.set("session", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
    sameSite: "lax",
  });

  if (businessId) {
    cookieStore.set("business_id", businessId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
      sameSite: "lax",
    });
  }
};

const extractBusinessId = (data: Record<string, unknown>) => {
  const business = data.business as Record<string, unknown> | undefined;
  const nestedId =
    typeof business?._id === "string"
      ? business._id
      : typeof business?.id === "string"
        ? business.id
        : typeof business?.businessId === "string"
          ? business.businessId
          : undefined;

  if (nestedId) return nestedId;

  if (typeof data.businessId === "string") return data.businessId;
  if (typeof data.id === "string") return data.id;
  if (typeof data._id === "string") return data._id;

  return undefined;
};

export async function createSetupMiraUser(
  data: SetupMiraUserInput,
): Promise<ActionResult<SetupMiraUserResponse>> {
  try {
    const response = await axios.post<SetupMiraUserResponse>(
      "onboarding/setup-mira/user",
      {
        name: data.name,
        email: data.email,
        mobile_number: data.mobile_number,
        password: data.password,
      },
    );

    await setAuthCookies(response.data.access_token);

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to create setup user"),
    };
  }
}

export async function createSetupMiraBusiness(
  data: SetupMiraBusinessInput,
): Promise<
  ActionResult<{
    response: SetupMiraBusinessResponse;
    businessId?: string;
  }>
> {
  try {
    const response = await axios.post<SetupMiraBusinessResponse>(
      "onboarding/setup-mira/business",
      {
        name: data.business_name,
        business_type: data.business_type,
        description: data.description,
        mobile_number: data.business_mobile_number,
        email: data.business_email,
        address: data.address,
        timezone: data.timezone,
        ownerRole: data.ownerRole || "owner",
        website: data.website,
        social_media_urls: data.social_media_urls,
        availability: data.availability,
      },
    );

    const businessId = extractBusinessId(
      response.data as unknown as Record<string, unknown>,
    );

    if (businessId) {
      const cookieStore = await cookies();
      cookieStore.set("business_id", businessId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
        sameSite: "lax",
      });
    }

    return {
      success: true,
      data: {
        response: response.data,
        businessId,
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to create setup business"),
    };
  }
}

export async function createSetupMiraBillingSetupIntent(
  data: SetupMiraBillingSetupIntentInput,
): Promise<ActionResult<SetupMiraBillingSetupIntentResponse>> {
  try {
    const response = await axios.post<SetupMiraBillingSetupIntentResponse>(
      "onboarding/setup-mira/billing/setup-intent",
      data,
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to create billing setup intent",
      ),
    };
  }
}

export async function activateSetupMira(
  data: SetupMiraActivateInput,
): Promise<ActionResult<SetupMiraActivateResponse>> {
  try {
    const response = await axios.post<SetupMiraActivateResponse>(
      "onboarding/setup-mira/activate",
      data,
    );

    const businessId = response.data.business?.id;
    if (businessId) {
      const cookieStore = await cookies();
      cookieStore.set("business_id", businessId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
        sameSite: "lax",
      });
    }

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to activate setup"),
    };
  }
}

export async function getSetupMiraStatus(): Promise<
  ActionResult<SetupMiraStatusResponse>
> {
  try {
    const response = await axios.get<SetupMiraStatusResponse>(
      "onboarding/setup-mira/status",
    );

    return { success: true, data: response.data };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch setup status"),
    };
  }
}
