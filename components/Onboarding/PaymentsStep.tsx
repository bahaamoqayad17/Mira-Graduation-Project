"use client";

import { motion } from "framer-motion";
import { Check, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StepProps } from "./types";
import { createStripeConnectAccount } from "@/actions/auth-actions";
import { toast } from "sonner";
import { useState } from "react";
import { useTranslations } from "next-intl";

interface PaymentsStepProps extends StepProps {
  onSkip?: () => void;
}

export default function PaymentsStep({
  formData,
  setFormData,
  onSkip,
  error,
}: PaymentsStepProps) {
  const t = useTranslations("OnboardingPage.payments");
  const [loading, setLoading] = useState(false);

  const handleConnectStripe = async () => {
    setLoading(true);
    try {
      const result = await createStripeConnectAccount(
        `${window.location.origin}${window.location.pathname}?step=4`,
      );
      if (result.success) {
        setFormData({ ...formData, stripeConnected: true });
      }
      if (result.data) {
        window.location.assign(result.data);
      }
      
      
    } catch (error) {
      console.error("Error connecting Stripe:", error);
      toast.error(t("connectError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      key="step3"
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

      {error && (
        <div
          className="p-4 rounded-md bg-destructive/10 border border-destructive/20"
          role="alert"
        >
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div
        className={`p-8 rounded-2xl border-2 transition-all ${
          formData.stripeConnected
            ? "border-primary bg-gradient-to-r from-primary/5 to-accent/5"
            : "border-border"
        }`}
      >
        <div className="flex items-center gap-6 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-[#635BFF] flex items-center justify-center">
            <span className="text-white text-2xl font-bold">S</span>
          </div>
          <div>
            <h3 className="font-medium text-foreground text-lg">
              Stripe Connect
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("stripeDescription")}
            </p>
          </div>
        </div>

          <Button
            className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
            disabled={loading}
            onClick={() =>
              handleConnectStripe()
            }
          >
            <ExternalLink className="w-4 h-4 me-2" />
            {loading ? <><Loader2 className="w-4 h-4 me-2 animate-spin" />  <span>{t("connecting")}</span></> : t("connect")}
          </Button>
      </div>

      <div className="bg-secondary/50 rounded-xl p-6">
        <h4 className="font-medium text-foreground mb-4">
          {t("featuresTitle")}
        </h4>
        <ul className="space-y-3">
          {[
            t("features.deposits"),
            t("features.cards"),
            t("features.links"),
            t("features.refunds"),
          ].map((feature) => (
            <li
              key={feature}
              className="flex items-center gap-3 text-sm text-muted-foreground"
            >
              <Check className="w-4 h-4 text-primary" />
              {feature}
            </li>
          ))}
        </ul>
      </div>

      {onSkip && (
        <Button
          variant="ghost"
          onClick={onSkip}
          className="text-muted-foreground"
        >
          {t("skip")}
        </Button>
      )}
    </motion.div>
  );
}
