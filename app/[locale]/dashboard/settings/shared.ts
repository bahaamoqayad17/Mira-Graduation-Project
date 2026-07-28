import type { ApiBusiness } from "@/types/business";

export interface SettingsBusinessInfo {
  name: string;
  email: string;
  phone: string;
  twilioMobileNumber: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  description: string;
  business_type: string;
}

export interface SettingsIntegrations {
  stripeConnected: boolean;
  calendarProvider: string;
  squareConnected: boolean;
  googleCalendarConnected: boolean;
}

export const mapCalendarProviderToUI = (
  provider?: ApiBusiness["calendar_provider"] | "lucien-platform",
): string => {
  if (provider === "lucien-platform") return "lucien";
  return provider || "native";
};

export const mapCalendarProviderToAPI = (
  provider: string,
): "native" | "square" | "lucien-platform" => {
  if (provider === "lucien") return "lucien-platform";
  if (provider === "square") return "square";
  return "native";
};
