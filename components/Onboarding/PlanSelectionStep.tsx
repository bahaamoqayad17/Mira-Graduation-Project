"use client";

import { motion } from "framer-motion";
import { Check, CreditCard, Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StepProps } from "./types";
import {
  getOnboardingPlans,
  startOnboardingSubscriptionCheckout,
} from "@/actions/auth-actions";
import { getBusiness } from "@/actions/business-actions";
import { ApiOnboardingPlan } from "@/types/onboarding";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";

const formatPlanPrice = (plan: ApiOnboardingPlan, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: (plan.currency || "USD").toUpperCase(),
  }).format((plan.amountCents || 0) / 100);

export default function PlanSelectionStep({
  formData,
  setFormData,
  error,
}: StepProps) {
  const t = useTranslations("OnboardingPage.plan");
  const locale = useLocale();
  const searchParams = useSearchParams();
  const subscriptionStatus = searchParams.get("subscription");
  const handledSubscriptionStatusRef = useRef<string | null>(null);
  const [plans, setPlans] = useState<ApiOnboardingPlan[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.id === formData.selectedPlanId),
    [plans, formData.selectedPlanId],
  );

  useEffect(() => {
    let isMounted = true;

    const loadPlans = async () => {
      setIsLoadingPlans(true);
      setLocalError(null);

      const result = await getOnboardingPlans();
      if (!isMounted) return;

      if (result.error) {
        setLocalError(result.error);
        setIsLoadingPlans(false);
        return;
      }

      const nextPlans = result.data?.plans || [];
      setPlans(nextPlans);

      const firstAvailable = nextPlans.find(
        (plan) => plan.stripePriceConfigured,
      );
      if (firstAvailable) {
        setFormData((prev) => {
          if (prev.selectedPlanId) return prev;
          return {
            ...prev,
            selectedPlanId: firstAvailable.id,
            selectedPlanCode: firstAvailable.code,
          };
        });
      }

      setIsLoadingPlans(false);
    };

    const syncSubscriptionState = async () => {
      const shouldHandleStatus =
        !!subscriptionStatus &&
        handledSubscriptionStatusRef.current !== subscriptionStatus;

      if (shouldHandleStatus) {
        handledSubscriptionStatusRef.current = subscriptionStatus;
      }

      if (subscriptionStatus === "success" && shouldHandleStatus) {
        setFormData((prev) => {
          if (prev.subscriptionPaid) return prev;
          return { ...prev, subscriptionPaid: true };
        });
        toast.success(t("paymentSuccess"));
        return;
      }

      if (subscriptionStatus === "cancelled" && shouldHandleStatus) {
        toast.error(t("checkoutCancelled"));
      }

      const businessResult = await getBusiness();
      if (!isMounted || businessResult.error || !businessResult.data) return;

      const hasActiveSubscription =
        !!businessResult.data.plan?.stripeSubscriptionId ||
        !!businessResult.data.activeSubscription;

      if (hasActiveSubscription) {
        setFormData((prev) => ({ ...prev, subscriptionPaid: true }));
      }
    };

    loadPlans();
    syncSubscriptionState();

    return () => {
      isMounted = false;
    };
  }, [setFormData, subscriptionStatus, t]);

  const handleSelectPlan = (plan: ApiOnboardingPlan) => {
    if (!plan.stripePriceConfigured) return;
    setFormData((prev) => ({
      ...prev,
      selectedPlanId: plan.id,
      selectedPlanCode: plan.code,
    }));
  };

  const handleCheckout = async () => {
    if (!formData.selectedPlanId) {
      toast.error(t("selectPlanFirst"));
      return;
    }

    setIsCheckingOut(true);
    setLocalError(null);

    const origin = window.location.origin;
    const result = await startOnboardingSubscriptionCheckout({
      planId: formData.selectedPlanId,
      success_url: `${origin}/onboarding?step=5&subscription=success`,
      cancel_url: `${origin}/onboarding?step=5&subscription=cancelled`,
    });

    if (result.error || !result.data?.checkoutUrl) {
      setLocalError(result.error || t("checkoutError"));
      setIsCheckingOut(false);
      return;
    }

    window.location.href = result.data.checkoutUrl;
  };

  return (
    <motion.div
      key="step5"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      <div>
        <h1 className="text-2xl font-semibold text-foreground mb-2">
          {t("title")}
        </h1>
        <p className="text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      {(error || localError) && (
        <div
          className="p-4 rounded-md bg-destructive/10 border border-destructive/20"
          role="alert"
        >
          <p className="text-sm text-destructive">{error || localError}</p>
        </div>
      )}

      {isLoadingPlans ? (
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t("loading")}
        </div>
      ) : (
        <div className="grid gap-4">
          {plans.map((plan) => {
            const isSelected = formData.selectedPlanId === plan.id;
            const isUnavailable = !plan.stripePriceConfigured;

            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => handleSelectPlan(plan)}
                disabled={isUnavailable}
                className={cn(
                  "text-left p-6 rounded-xl border-2 transition-all",
                  isSelected
                    ? "border-primary bg-gradient-to-r from-primary/5 to-accent/5"
                    : "border-border hover:border-primary/50",
                  isUnavailable &&
                    "opacity-60 cursor-not-allowed hover:border-border",
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-foreground">
                        {plan.name}
                      </h3>
                      {isUnavailable && (
                        <Badge variant="secondary">{t("unavailable")}</Badge>
                      )}
                    </div>
                    {plan.description && (
                      <p className="text-sm text-muted-foreground">
                        {plan.description}
                      </p>
                    )}
                    <p className="text-2xl font-semibold text-foreground">
                      {formatPlanPrice(plan, locale)}
                      <span className="text-sm font-normal text-muted-foreground">
                        /{plan.interval}
                      </span>
                    </p>
                  </div>
                  {isSelected && !isUnavailable && (
                    <Check className="w-5 h-5 text-primary mt-1" />
                  )}
                </div>

                {plan.features?.length > 0 && (
                  <ul className="mt-4 grid gap-2">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-sm text-muted-foreground"
                      >
                        <Check className="w-4 h-4 text-primary" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                )}
              </button>
            );
          })}
          {plans.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {t("empty")}
            </p>
          )}
        </div>
      )}

      <div className="bg-secondary/50 rounded-xl p-6 space-y-3">
        {formData.subscriptionPaid ? (
          <div className="flex items-center gap-2 text-success">
            <Check className="w-4 h-4" />
            <p className="text-sm font-medium">
              {t("confirmed")}
            </p>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {t("checkoutNote")}
            </p>
            <Button
              type="button"
              onClick={handleCheckout}
              disabled={!selectedPlan || isCheckingOut}
              className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
            >
              {isCheckingOut ? (
                <>
                  <Loader2 className="w-4 h-4 me-2 animate-spin" />
                  {t("redirecting")}
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 me-2" />
                  {t("pay")}
                </>
              )}
            </Button>
          </>
        )}
      </div>
    </motion.div>
  );
}
