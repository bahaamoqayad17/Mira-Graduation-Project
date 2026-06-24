export interface ApiOnboardingPlan {
  id: string;
  code: string;
  name: string;
  description?: string;
  features: string[];
  currency: string;
  amountCents: number;
  interval: string;
  stripePriceConfigured: boolean;
}

export interface ApiOnboardingPlansResponse {
  plans: ApiOnboardingPlan[];
}

export interface ApiOnboardingSubscriptionCheckoutResponse {
  checkoutUrl: string;
  checkoutSessionId: string;
  subscriptionId: string;
  plan: ApiOnboardingPlan;
}
