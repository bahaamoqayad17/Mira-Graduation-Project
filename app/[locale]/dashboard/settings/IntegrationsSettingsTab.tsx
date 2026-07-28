"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Calendar, CheckCircle2, CreditCard, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SettingsIntegrations } from "./shared";

export default function IntegrationsSettingsTab({
  integrations,
  setIntegrations,
  allowMutations,
  stripeStatusText,
  stripeIsConnected,
  stripeNeedsOnboarding,
  stripeOnboardingUrl,
}: {
  integrations: SettingsIntegrations;
  setIntegrations: React.Dispatch<React.SetStateAction<SettingsIntegrations>>;
  allowMutations: boolean;
  stripeStatusText: string;
  stripeIsConnected: boolean;
  stripeNeedsOnboarding: boolean;
  stripeOnboardingUrl?: string;
}) {
  const t = useTranslations("DashboardSettings");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            {t("integrations.calendar.title")}
          </CardTitle>
          <CardDescription>
            {t("integrations.calendar.description")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4">
            {[
              {
                id: "native",
                name: t("integrations.calendar.native.name"),
                description: t("integrations.calendar.native.description"),
                icon: <Calendar className="h-5 w-5 text-primary" />,
              },
            ].map((provider) => (
              <div
                key={provider.id}
                onClick={() => {
                  if (!allowMutations) return;
                  setIntegrations((current) => ({
                    ...current,
                    calendarProvider: provider.id,
                  }));
                }}
                className={`relative flex cursor-pointer items-center gap-4 rounded-lg border-2 p-4 transition-all ${
                  integrations.calendarProvider === provider.id
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
                  {provider.icon}
                </div>
                <div className="flex-1">
                  <span className="font-medium">{provider.name}</span>
                  <p className="text-sm text-muted-foreground">
                    {provider.description}
                  </p>
                </div>
                {integrations.calendarProvider === provider.id ? (
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                ) : null}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            {t("integrations.payments.title")}
          </CardTitle>
          <CardDescription>
            {t("integrations.payments.description")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#635BFF] font-bold text-white">
                S
              </div>
              <div>
                <p className="font-medium">Stripe</p>
                <p className="text-sm text-muted-foreground">
                  {stripeStatusText}
                </p>
              </div>
            </div>
            {integrations.stripeConnected ? (
              <div className="flex items-center gap-2">
                {stripeIsConnected ? (
                  <Badge className="border-success/20 bg-success/10 text-success">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    {t("integrations.payments.status.connected")}
                  </Badge>
                ) : null}
                {stripeNeedsOnboarding ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!allowMutations}
                    onClick={() => window.open(stripeOnboardingUrl || "", "_blank")}
                  >
                    {t("integrations.payments.actions.manage")}
                  </Button>
                ) : null}
              </div>
            ) : (
              <Button className="btn-gradient" disabled={!allowMutations}>
                <ExternalLink className="mr-2 h-4 w-4" />
                {t("integrations.payments.actions.connect")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

