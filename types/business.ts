import type { SetupMiraStatusTasks } from "@/types/setup-mira";

export interface ApiBusiness {
  _id: string;
  owner: {
    _id: string;
    email?: string;
    name?: string;
  };
  name: string;
  email: string;
  mobile_number: string;
  description?: string;
  logoUrl?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  business_type: string;
  timezone: string;
  currency: string;
  status: "active" | "paused" | "suspended";
  activePlan?: string;
  activeSubscription?: string;
  plan?: {
    name?: "starter" | "pro" | "enterprise";
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
    currentPeriodEnd?: string;
    cancelAtPeriodEnd?: boolean;
  };
  isActive: boolean;
  twilio?: {
    mobileNumber?: string;
  };
  stripeConnectAccountId?: string;
  calendar_provider?: "native" | "square";
  square?: {
    expires_at: Date;
  };
  createdAt?: string;
  updatedAt?: string;
}

// Frontend-friendly interface for form handling
export interface BusinessFormData {
  name: string;
  email: string;
  mobile_number: string;
  description?: string;
  logoUrl?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  business_type?: string;
  timezone?: string;
  currency?: string;
  calendar_provider?: "native" | "square" | "lucien-platform";
}

export interface ApiBusinessSetupStatus {
  businessId: string;
  activationStatus: string;
  liveBookingReady: boolean;
  tasks: SetupMiraStatusTasks;
}

export interface ApiBusinessBillingSummary {
  plan: {
    code: string;
    name: string;
    baseAmountCents?: number;
    usageAmountCents?: number;
    providerSeatAmountCents?: number;
    confirmedBookingUsageAmountCents?: number;
    currency: string;
  };
  currentPeriod: {
    startsAt: string;
    endsAt: string;
    confirmedBookings?: number;
    completedBookings?: number;
    billableProvidersCount?: number;
    providerSeatAmountCents?: number;
    usageAmountCents: number;
    estimatedTotalCents: number;
  };
  paymentMethod?: {
    brand?: string;
    last4?: string;
    expMonth?: number;
    expYear?: number;
  };
  billingStatus: string;
  nextBillingAt?: string;
}
