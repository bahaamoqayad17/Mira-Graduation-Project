"use client";

import { useTransition } from "react";
import { BriefcaseBusiness, CalendarClock, Clock3, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ProviderInfoCard from "@/components/provider/ProviderInfoCard";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import ProviderStatBox from "@/components/provider/ProviderStatBox";
import type { ProviderShellData } from "@/types/provider";
import { setActiveBusinessContext } from "@/actions/auth-actions";
import { useRouter } from "@/i18n/navigation";

export default function Client({
  data,
  allowContextSwitching = true,
  onBusinessChange,
}: {
  data: ProviderShellData;
  allowContextSwitching?: boolean;
  onBusinessChange?: (businessId: string) => Promise<void> | void;
}) {
  const { businesses, selectedBusiness } = data;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleBusinessSwitch = (businessId: string) => {
    startTransition(async () => {
      if (onBusinessChange) {
        await onBusinessChange(businessId);
        return;
      }

      const result = await setActiveBusinessContext({
        businessId,
        role: "provider",
      });
      if ("error" in result) return;
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Businesses
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Every business this provider can work inside
        </h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This page is now reading from the real provider businesses endpoint. It
          makes the provider&apos;s business memberships explicit and gives you a
          clean place to test business switching before we wire the deeper
          operational pages.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className={`bg-gradient-to-br ${selectedBusiness.accentClass} border-b border-primary/10`}>
            <CardTitle className="text-2xl">Business membership map</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              The active provider shell should always know which businesses this
              user can work inside, how many services are assigned there, and
              how much upcoming schedule load is already attached.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <ProviderStatBox
              label="Assigned businesses"
              value={`${businesses.length}`}
            />
            <ProviderStatBox
              label="Active services"
              value={`${selectedBusiness.serviceCount}`}
            />
            <ProviderStatBox
              label="Upcoming bookings"
              value={`${selectedBusiness.upcomingBookingsCount}`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Current business context</CardTitle>
            <CardDescription>
              The selected business controls the provider API scope through the
              live provider business header flow.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ProviderInfoCard
              label="Role label"
              value={selectedBusiness.roleLabel ?? ""}
            />
            <ProviderInfoCard
              label="Timezone and currency"
              value={selectedBusiness.summaryLine ?? ""}
            />
            <ProviderInfoCard
              label="Headline"
              value={selectedBusiness.headline ?? ""}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: BriefcaseBusiness, label: "Assigned businesses", value: `${businesses.length}`, note: "Real provider memberships from the backend", tone: "blue" as const },
          { icon: Sparkles, label: "Active services", value: `${selectedBusiness.serviceCount}`, note: "Services currently assigned in the active business", tone: "green" as const },
          { icon: CalendarClock, label: "Upcoming bookings", value: `${selectedBusiness.upcomingBookingsCount}`, note: "How much schedule load is already present", tone: "violet" as const },
          { icon: Clock3, label: "Business status", value: selectedBusiness.status, note: "Membership health in the selected business", tone: "amber" as const },
        ].map((metric) => (
          <ProviderMetricCard
            key={metric.label}
            icon={metric.icon}
            label={metric.label}
            value={metric.value}
            note={metric.note}
            tone={metric.tone}
          />
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {businesses.map((business) => (
          <Card
            key={business.id}
            className={business.id === selectedBusiness.id ? "border-primary/35 bg-primary/5" : ""}
          >
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-xl">{business.name}</CardTitle>
                  <CardDescription>{business.summaryLine}</CardDescription>
                </div>
                <BriefcaseBusiness className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Role</p>
                <p className="mt-2 font-medium">{business.roleLabel}</p>
              </div>
              <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Provider display name</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{business.providerDisplayName}</p>
              </div>
              <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Upcoming work</p>
                <p className="mt-2 text-sm text-muted-foreground">{business.upcomingBookingsCount} upcoming bookings • {business.serviceCount} assigned services</p>
              </div>
              <Button
                variant={business.id === selectedBusiness.id ? "secondary" : "outline"}
                className="w-full"
                disabled={
                  isPending ||
                  business.id === selectedBusiness.id ||
                  !allowContextSwitching
                }
                onClick={() => handleBusinessSwitch(business.id)}
              >
                {business.id === selectedBusiness.id
                  ? "Current business"
                  : allowContextSwitching
                    ? "Switch here"
                    : "Read only in this mode"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
