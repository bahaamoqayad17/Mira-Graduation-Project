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

export interface ApiBusinessBillingInvoiceSummary {
  id: string;
  subscriptionId: string | null;
  billingMonthKey: string;
  status: string;
  currency: string;
  periodStart: string | null;
  periodEnd: string | null;
  dueAt: string | null;
  finalizedAt: string | null;
  paidAt: string | null;
  totals: {
    baseChargeUsd: number;
    providerSeatChargeUsd: number;
    usageChargeUsd: number;
    subtotalUsd: number;
    discountUsd?: number;
    taxUsd?: number;
    totalUsd: number;
  } | null;
  summary: {
    billableProvidersCount: number;
    billableBookingsCount: number;
    providerSeatAmountUsd: number;
    bookingUsageAmountUsd: number;
    baseChargeUsd: number;
    providerSeatChargeUsd: number;
    usageChargeUsd: number;
    totalUsd: number;
  } | null;
  paymentLinkUrl: string | null;
  paymentLinkExpiresAt: string | null;
  lastSentAt: string | null;
  smsReminderSentAt: string | null;
  smsReminderCount: number;
  payment: {
    retryCount: number;
    attemptedAt: string | null;
    failedAt: string | null;
    lastFailureCode: string | null;
    lastFailureMessage: string | null;
    nextRetryAt: string | null;
  };
}

export interface ApiBusinessBillingInvoiceDetail
  extends ApiBusinessBillingInvoiceSummary {
  seatSnapshot: {
    billableProvidersCount: number;
    providerSeatAmountUsd: number;
    providerSeatChargeUsd: number;
    countedMemberIds: string[];
  };
  usageSnapshot: {
    billableBookingsCount: number;
    usageAmountPerBookingUsd: number;
    usageAmountUsd: number;
    countedUsageEventIds: string[];
  };
  providerBreakdown: Array<{
    memberId?: string | null;
    providerUserId?: string | null;
    providerName: string;
    billableBookings: number;
    seatChargeUsd: number;
    usageChargeUsd: number;
    totalAmountUsd: number;
  }>;
  attempts: Array<{
    id: string;
    attemptNumber: number;
    status: string;
    amountUsd: number;
    currency: string;
    paymentIntentId: string | null;
    paymentMethodId: string | null;
    failureCode: string | null;
    failureMessage: string | null;
    attemptedAt: string | null;
    completedAt: string | null;
  }>;
}
