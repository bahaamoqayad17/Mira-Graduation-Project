export interface OnboardingFormData {
  // Business Info
  name: string;
  email: string;
  mobile_number: string;
  country_code: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  description: string;
  business_type?: string;

  // AI Settings
  aiTone: string;
  customPrompt?: string;
  greetingMessage?: string;
  fallbackMessage?: string;

  // Phone (legacy - keeping for backward compatibility)
  phoneNumber: string;
  countryCode: string;

  // Payments
  stripeConnected: boolean;

  // Calendar
  calendarProvider: string;

  // Subscription
  selectedPlanId?: string;
  selectedPlanCode?: string;
  subscriptionPaid: boolean;
}

export interface StepProps {
  formData: OnboardingFormData;
  setFormData: React.Dispatch<React.SetStateAction<OnboardingFormData>>;
  onSubmit?: () => Promise<{ success: boolean; error?: string }>;
  isLoading?: boolean;
  error?: string | null;
}
