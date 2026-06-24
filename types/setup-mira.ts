import type { ApiDaySchedule } from "@/types/availability";

export type SetupMiraAvailabilityPreset =
  | "standard"
  | "extended"
  | "weekend_friendly"
  | "custom";

export interface SetupMiraStatusTasks {
  billing: boolean;
  availability: boolean;
  aiSettings: boolean;
  services: boolean;
  providers: boolean;
  calendar: boolean;
  phoneNumber: boolean;
}

export interface SetupMiraAddress {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

export interface SetupMiraUserInput {
  name: string;
  email: string;
  mobile_number: string;
  password: string;
  confirm_password?: string;
}

export interface SetupMiraUserResponse {
  access_token: string;
  user: {
    id: string;
    name: string;
    email: string;
    mobile_number: string;
    role: string;
  };
}

export interface SetupMiraAvailabilityInput {
  preset: SetupMiraAvailabilityPreset;
  timezone: string;
  weekly?: ApiDaySchedule[];
}

export interface SetupMiraBusinessInput {
  business_name: string;
  business_type: string;
  description?: string;
  business_mobile_number: string;
  business_email: string;
  address?: SetupMiraAddress;
  timezone: string;
  ownerRole?: string;
  website?: string;
  social_media_urls?: string[];
  availability: SetupMiraAvailabilityInput;
}

export interface SetupMiraBusinessResponse {
  business: {
    id: string;
    name: string;
    status: string;
    miraStatus: string;
    timezone?: string;
    currency?: string;
  };
  availability: SetupMiraAvailabilityInput;
  aiSettings: {
    created: boolean;
    tone?: string;
    responseLength?: string;
  };
  setupStatus: SetupMiraStatusTasks;
}

export interface SetupMiraBillingSetupIntentInput {
  businessId: string;
  cardholderName: string;
}

export interface SetupMiraBillingSetupIntentResponse {
  stripeCustomerId: string;
  setupIntentId: string;
  clientSecret: string;
}

export interface SetupMiraActivationBillingInput {
  setupIntentId: string;
  paymentMethodId: string;
  stripeCustomerId: string;
  billingAcknowledged: boolean;
  billingTermsVersion: string;
}

export interface SetupMiraActivateInput {
  businessId: string;
  preferences: string[];
  miraStandard: {
    accepted: boolean;
    version: string;
  };
  billing: SetupMiraActivationBillingInput;
}

export interface SetupMiraActivateResponse {
  business: {
    id: string;
    name: string;
    status: string;
    miraStatus: string;
  };
  subscription: {
    id: string;
    provider: string;
    status: string;
    planCode: string;
    baseAmountCents?: number;
    usageAmountCents?: number;
    providerSeatAmountCents?: number;
    confirmedBookingUsageAmountCents?: number;
    billableProvidersCount?: number;
    currency: string;
    interval: string;
  };
  redirectTo: string;
}

export interface SetupMiraStatusResponse {
  businessId: string;
  activationStatus: string;
  liveBookingReady: boolean;
  tasks: SetupMiraStatusTasks;
}
