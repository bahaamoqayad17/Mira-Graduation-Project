"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence } from "framer-motion";
import {
  ChevronRight,
  ChevronLeft,
  Bot,
  CreditCard,
  Calendar,
  Check,
  Building,
  Loader2,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import Logo from "@/components/Logo";
import AIPersonalityStep from "@/components/Onboarding/AIPersonalityStep";
import PaymentsStep from "@/components/Onboarding/PaymentsStep";
import CalendarStep from "@/components/Onboarding/CalendarStep";
import PlanSelectionStep from "@/components/Onboarding/PlanSelectionStep";
import { OnboardingFormData } from "@/components/Onboarding/types";
import BusinessSetupStep from "@/components/Onboarding/BusinessSetupStep";
import { createBusiness, createCalendarProvider, updateAISettings } from "@/actions/auth-actions";

const stepIcons = [Building, Bot, CreditCard, Calendar, Wallet];

export default function Onboarding() {
  const t = useTranslations("OnboardingPage");
  const router = useRouter();
  const searchParams = useSearchParams();
  const steps = stepIcons.map((icon, index) => ({
    id: index + 1,
    title: t(`steps.${index + 1}`),
    icon,
  }));
  
  // Get initial step from URL params, default to 1
  const getInitialStep = () => {
    const stepParam = searchParams.get("step");
    if (stepParam) {
      const step = parseInt(stepParam, 10);
      if (step >= 1 && step <= steps.length) {
        return step;
      }
    }
    return 1;
  };

  const [currentStep, setCurrentStep] = useState(getInitialStep());
  // Loading states for each step
  const [stepLoading, setStepLoading] = useState<{
    [key: number]: boolean;
  }>({
    1: false,
    2: false,
    3: false,
    4: false,
    5: false,
  });
  const [stepError, setStepError] = useState<string | null>(null);
  const [formData, setFormData] = useState<OnboardingFormData>({
    // Business Info
    name: "",
    email: "",
    mobile_number: "",
    country_code: "+1",
    address: {
      street: "",
      city: "",
      state: "",
      zip: "",
      country: "",
    },
    description: "",
    business_type: "",

    // AI Settings
    aiTone: "friendly",
    customPrompt: "",
    greetingMessage: t("ai.defaultGreeting"),
    fallbackMessage: t("ai.defaultFallback"),

    // Phone (legacy)
    phoneNumber: "",
    countryCode: "+1",

    // Payments
    stripeConnected: false,

    // Calendar
    calendarProvider: "native",

    // Subscription
    selectedPlanId: "",
    selectedPlanCode: "",
    subscriptionPaid: false,
  });

  const progress = (currentStep / steps.length) * 100;

  // Helper function to combine country code and phone number
  const combinePhoneNumber = (countryCode: string, phoneNumber: string) => {
    if (!phoneNumber.trim()) return "";
    const cleanNumber = phoneNumber.replace(/\D/g, "");
    return countryCode + cleanNumber;
  };

  // Handle step 1 submission (Business Setup)
  const handleStep1Submit = async () => {
    setStepLoading({ ...stepLoading, 1: true });
    setStepError(null);

    try {
      // Prepare business data according to API structure
      const businessPhone = combinePhoneNumber(
        formData.country_code || "+1",
        formData.mobile_number || formData.phoneNumber || ""
      );

      const businessData: Parameters<typeof createBusiness>[0] = {
        name: formData.name.trim(),
        business_type: formData.business_type || "Other",
        mobile_number: businessPhone,
      };

      // Add contact object with email and phone if email exists
      if (formData.email?.trim()) {
            businessData.email = formData.email.trim();
        if (businessPhone) {
          businessData.mobile_number = businessPhone;
        }
      }

      // Add optional fields if they exist
      if (formData.description?.trim()) {
        businessData.description = formData.description.trim();
      }

      if (formData.address) {
        const addressFields: NonNullable<
          Parameters<typeof createBusiness>[0]["address"]
        > = {};
        if (formData.address.street?.trim())
          addressFields.street = formData.address.street.trim();
        if (formData.address.city?.trim())
          addressFields.city = formData.address.city.trim();
        if (formData.address.state?.trim())
          addressFields.state = formData.address.state.trim();
        if (formData.address.zip?.trim())
          addressFields.zip = formData.address.zip.trim();
        if (formData.address.country?.trim())
          addressFields.country = formData.address.country.trim();

        if (Object.keys(addressFields).length > 0) {
          businessData.address = addressFields;
        }
      }

      const result = await createBusiness(businessData);

      if (result.error) {
        setStepError(result.error);
        setStepLoading({ ...stepLoading, 1: false });
        return { success: false, error: result.error };
      }

      setStepLoading({ ...stepLoading, 1: false });
      return { success: true };
    } catch {
      const errorMessage = t("errors.unexpected");
      setStepError(errorMessage);
      setStepLoading({ ...stepLoading, 1: false });
      return { success: false, error: errorMessage };
    }
  };

  // Handle step 2 submission (AI Personality)
  const handleStep2Submit = async () => {
    setStepLoading({ ...stepLoading, 2: true });
    setStepError(null);

    try {
      // Map form data to API structure
      const aiSettingsData: Parameters<typeof updateAISettings>[0] = {
        tone: formData.aiTone === "custom" ? "custom" : formData.aiTone,
      };

      // Add greeting and fallback messages
      if (formData.greetingMessage?.trim()) {
        aiSettingsData.greetingMessage = formData.greetingMessage.trim();
      }

      if (formData.fallbackMessage?.trim()) {
        aiSettingsData.fallbackMessage = formData.fallbackMessage.trim();
      }

      // Add custom prompt if tone is custom
      if (formData.aiTone === "custom" && formData.customPrompt?.trim()) {
        aiSettingsData.customPrompt = formData.customPrompt.trim();
      }

      const result = await updateAISettings(aiSettingsData);

      if (result.error) {
        setStepError(result.error);
        setStepLoading({ ...stepLoading, 2: false });
        return { success: false, error: result.error };
      }

      setStepLoading({ ...stepLoading, 2: false });
      return { success: true };
    } catch {
      const errorMessage = t("errors.unexpected");
      setStepError(errorMessage);
      setStepLoading({ ...stepLoading, 2: false });
      return { success: false, error: errorMessage };
    }
  };

  // Handle step 4 submission (Calendar)
  const handleStep4Submit = async () => {
    setStepLoading({ ...stepLoading, 4: true });
    setStepError(null);

    try {
      // TODO: Implement API call for Calendar provider
      const result = await createCalendarProvider(formData.calendarProvider);

      if (result.error) {
        setStepError(result.error);
        setStepLoading({ ...stepLoading, 4: false });
        return { success: false, error: result.error };
      }

      setStepLoading({ ...stepLoading, 4: false });
      return { success: true };
    } catch {
      const errorMessage = t("errors.unexpected");
      setStepError(errorMessage);
      setStepLoading({ ...stepLoading, 4: false });
      return { success: false, error: errorMessage };
    }
  };

  const nextStep = async () => {
    // Submit current step data before proceeding
    let result;
    switch (currentStep) {
      case 1:
        result = await handleStep1Submit();
        break;
      case 2:
        result = await handleStep2Submit();
        break;
      case 4:
        result = await handleStep4Submit();
        break;
      default:
        result = { success: true };
    }

    if (!result.success) {
      return; // Don't proceed if submission failed
    }

    // Proceed to next step or complete onboarding
    if (currentStep < steps.length) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      setStepError(null); // Clear error when moving to next step
      
      // Update URL with new step
      const params = new URLSearchParams(searchParams.toString());
      params.set("step", nextStep.toString());
      router.push(`/onboarding?${params.toString()}`, { scroll: false });
    } else {
      // Complete onboarding
      router.push("/dashboard");
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      const prevStepNum = currentStep - 1;
      setCurrentStep(prevStepNum);
      
      // Update URL with previous step
      const params = new URLSearchParams(searchParams.toString());
      params.set("step", prevStepNum.toString());
      router.push(`/onboarding?${params.toString()}`, { scroll: false });
    }
  };

  // Update step when URL parameter changes (e.g., browser back/forward)
  useEffect(() => {
    const stepParam = searchParams.get("step");
    if (stepParam) {
      const step = parseInt(stepParam, 10);
      if (step >= 1 && step <= steps.length && step !== currentStep) {
        setCurrentStep(step);
      }
    } else if (currentStep !== 1) {
      // If no step param but we're not on step 1, sync URL
      const params = new URLSearchParams(searchParams.toString());
      params.set("step", currentStep.toString());
      router.replace(`/onboarding?${params.toString()}`, { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const canProceed = () => {
    // Don't allow proceeding if current step is loading
    if (stepLoading[currentStep] === true) return false;

    switch (currentStep) {
      case 1:
        // Business Setup: require name, business_type, email, and phone
        return (
          formData.name?.trim().length > 0 &&
          (formData.business_type?.trim()?.length ?? 0) > 0 &&
          formData.email?.trim().length > 0 &&
          formData.mobile_number?.trim().length >= 0
        );
      case 2:
        // AI Personality
        if (!formData.aiTone) return false;
        if (formData.aiTone === "custom") {
          // For custom, require greeting and fallback messages
          return (
            formData.greetingMessage?.trim().length &&
            formData.fallbackMessage?.trim().length
          );
        }
        // For predefined tones, they're valid if tone is selected
        return true;
      case 3:
        return true; // Stripe is optional
      case 4:
        return formData.calendarProvider;
      case 5:
        return formData.subscriptionPaid === true;
      default:
        return true;
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left sidebar */}
      <div className="hidden lg:flex w-80 bg-gradient-to-b from-card to-card/50 border-r border-border flex-col p-8 relative overflow-hidden">
        {/* Background effects */}
        <div className="absolute top-0 left-0 w-[300px] h-[300px] bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3 mb-12 relative">
          <div className="relative w-10 h-10">
            <Logo size={40} />
          </div>
          <span className="leading-tight">
            <span className="block text-lg font-semibold text-foreground">
              {t("brand.name")}
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {t("brand.poweredBy")}
            </span>
          </span>
        </div>

        <div className="space-y-2 flex-1 relative">
          {steps.map((step) => (
            <div
              key={step.id}
              className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                step.id === currentStep
                  ? "bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/30"
                  : step.id < currentStep
                  ? "text-muted-foreground"
                  : "opacity-50"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  step.id < currentStep
                    ? "bg-gradient-to-br from-primary to-accent text-white"
                    : step.id === currentStep
                    ? "bg-gradient-to-br from-primary to-accent text-white"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {step.id < currentStep ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <step.icon className="w-5 h-5" />
                )}
              </div>
              <div>
                <p
                  className={`text-sm ${
                    step.id === currentStep ? "text-foreground font-medium" : ""
                  }`}
                >
                  {t("stepLabel", { step: step.id })}
                </p>
                <p
                  className={`font-medium ${
                    step.id === currentStep
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {step.title}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-8 border-t border-border relative">
          <p className="text-sm text-muted-foreground">{t("help.title")}</p>
          <a href="#" className="text-primary hover:underline text-sm">
            {t("help.contact")}
          </a>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        {/* Mobile header */}
        <div className="lg:hidden p-6 border-b border-border">
          <div className="flex items-center gap-3 mb-4">
            <Logo size={32} />
            <span className="leading-tight">
              <span className="block font-semibold text-foreground">
                {t("brand.name")}
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {t("brand.poweredBy")}
              </span>
            </span>
          </div>
          <Progress value={progress} className="h-2" />
          <p className="text-sm text-muted-foreground mt-2">
            {t("mobileProgress", { current: currentStep, total: steps.length })}
          </p>
        </div>

        {/* Desktop progress */}
        <div className="hidden lg:block p-6 border-b border-border">
          <Progress value={progress} className="h-2 max-w-lg mx-auto" />
        </div>

        {/* Form content */}
        <div className="flex-1 p-6 lg:p-12 overflow-y-auto">
          <div className="max-w-2xl mx-auto">
            <AnimatePresence mode="wait">
              {currentStep === 1 && (
                <BusinessSetupStep
                  formData={formData}
                  setFormData={setFormData}
                  isLoading={stepLoading[1]}
                  error={stepError}
                />
              )}
              {currentStep === 2 && (
                <AIPersonalityStep
                  formData={formData}
                  setFormData={setFormData}
                  isLoading={stepLoading[2]}
                  error={stepError}
                />
              )}
              {currentStep === 3 && (
                <PaymentsStep
                  formData={formData}
                  setFormData={setFormData}
                  onSkip={nextStep}
                  isLoading={stepLoading[3]}
                  error={stepError}
                />
              )}
              {currentStep === 4 && (
                <CalendarStep
                  formData={formData}
                  setFormData={setFormData}
                  isLoading={stepLoading[4]}
                  error={stepError}
                />
              )}
              {currentStep === 5 && (
                <PlanSelectionStep
                  formData={formData}
                  setFormData={setFormData}
                  isLoading={stepLoading[5]}
                  error={stepError}
                />
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer navigation */}
        <div className="border-t border-border p-6">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={prevStep}
              disabled={currentStep === 1}
              className="gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              {t("actions.back")}
            </Button>

            <Button
              onClick={nextStep}
              disabled={!canProceed()}
              className="bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity gap-2 min-w-[140px] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {stepLoading[currentStep] ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("actions.saving")}
                </>
              ) : currentStep === steps.length ? (
                t("actions.complete")
              ) : (
                t("actions.continue")
              )}
              {!stepLoading[currentStep] && (
                <ChevronRight className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
