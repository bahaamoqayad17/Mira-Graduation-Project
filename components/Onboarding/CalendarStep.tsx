"use client";

import { motion } from "framer-motion";
import { Check, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StepProps } from "./types";
import Image from "next/image";
import { useTranslations } from "next-intl";

const calendarProviders = [
  // {
  //   id: "lucien-faber",
  //   name: "Lucien Platform",
  //   icon: "✨",
  //   description:
  //     "Use our powerful built-in calendar with all features included",
  //   // recommended: true,
  // },
  // {
  //   id: "square",
  //   name: "Square",
  //   icon: <Image src="/square.png" width={32} height={32} alt="Square" />,
  //   description: "Connect your existing Square account",
  //   requiresOAuth: true,
  // },
  {
    id: "native",
    name: "Native Calendar",
    icon: "📅",
    description: "Sync with Google Calendar or Apple Calendar",
    recommended: true,
  },
];

export default function CalendarStep({
  formData,
  setFormData,
  error,
}: StepProps) {
  const t = useTranslations("OnboardingPage.calendar");
  void calendarProviders;
  const localizedCalendarProviders = [
    {
      id: "square",
      name: "Square",
      icon: <Image src="/square.png" width={32} height={32} alt="Square" />,
      description: t("providers.squareDescription"),
      requiresOAuth: true,
    },
    {
      id: "native",
      name: t("providers.nativeName"),
      icon: "📅",
      description: t("providers.nativeDescription"),
      recommended: true,
    },
  ];

  return (
    <motion.div
      key="step4"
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
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      {error && (
        <div
          className="p-4 rounded-md bg-destructive/10 border border-destructive/20"
          role="alert"
        >
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div className="grid gap-4">
        {localizedCalendarProviders.map((provider) => (
          <div
            key={provider.id}
            onClick={() =>
              setFormData({
                ...formData,
                calendarProvider: provider.id,
              })
            }
            className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${
              formData.calendarProvider === provider.id
                ? "border-primary bg-gradient-to-r from-primary/5 to-accent/5"
                : "border-border hover:border-primary/50"
            }`}
          >
            <div className="flex items-center gap-4">
              <div className="bg-white rounded-full p-2">{provider.icon}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-foreground">
                    {provider.name}
                  </h3>
                  {provider.recommended && (
                    <span className="px-2 py-0.5 bg-gradient-to-r from-primary/10 to-accent/10 text-primary text-xs rounded-full border border-primary/20">
                      {t("recommended")}
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {provider.description}
                </p>
              </div>
              {formData.calendarProvider === provider.id && (
                <Check className="w-5 h-5 text-primary" />
              )}
            </div>

            {provider.requiresOAuth &&
              formData.calendarProvider === provider.id && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-4 pt-4 border-t border-border"
                >
                  <Button variant="outline" className="w-full">
                    <ExternalLink className="w-4 h-4 me-2" />
                    {t("connectSquare")}
                  </Button>
                </motion.div>
              )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
