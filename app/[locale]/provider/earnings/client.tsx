"use client";

import {
  CreditCard,
  DollarSign,
  Landmark,
  Scissors,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderFeatureTile from "@/components/provider/ProviderFeatureTile";
import ProviderGuidanceList from "@/components/provider/ProviderGuidanceList";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import ProviderStatBox from "@/components/provider/ProviderStatBox";
import type { ProviderPageData } from "@/lib/provider/mock-data";

export default function Client({
  data,
  routeBase = "/provider",
  availableRoutes,
}: {
  data: ProviderPageData;
  routeBase?: string;
  availableRoutes?: string[];
}) {
  const { selectedBusiness, bookings, services } = data;
  const canNavigate = (href: string) =>
    !availableRoutes || availableRoutes.includes(href);

  const completedRevenue = bookings
    .filter((booking) => booking.status === "completed")
    .reduce((sum, booking) => sum + Number(booking.amount.replace(/[^0-9.]/g, "")), 0);

  const averageTicket =
    bookings.length > 0
      ? `$${Math.round(
          bookings.reduce(
            (sum, booking) => sum + Number(booking.amount.replace(/[^0-9.]/g, "")),
            0,
          ) / bookings.length,
        )}`
      : "$0";

  const topService =
    services.find((service) => service.enabled)?.name ?? "Haircut + Beard";

  const payoutMoments = [
    {
      title: "What is already earned",
      body: `Completed appointments have already generated about $${completedRevenue} in this business view.`,
    },
    {
      title: "What is still pending",
      body: `${selectedBusiness.pendingPayout} is still waiting for the next payout cycle.`,
    },
    {
      title: "What lifts the ticket",
      body: `${topService} is still the cleanest path to a stronger average ticket right now.`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Earnings
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Know what your work is producing
        </h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This page should stay personal. It is not business-wide billing. It is the
          provider&apos;s own payout visibility, service mix, and revenue story within{" "}
          {selectedBusiness.name}.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className={`bg-gradient-to-br ${selectedBusiness.accentClass} border-b border-primary/10`}>
            <CardTitle className="text-2xl">Earnings snapshot</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              Providers should immediately understand what has already been earned,
              what is still pending, and which service mix is pulling the strongest weight.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <ProviderStatBox
              label="Completed revenue"
              value={`$${completedRevenue}`}
            />
            <ProviderStatBox
              label="Pending payout"
              value={selectedBusiness.pendingPayout}
            />
            <ProviderStatBox
              label="Average ticket"
              value={averageTicket}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">What this should help you do</CardTitle>
            <CardDescription>
              Earnings should create clarity, not anxiety.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProviderGuidanceList
              items={[
                "See your payout picture quickly. You should not need to decode accounting just to understand what you earned this week.",
                "Connect revenue to behavior. Service mix, rebooking, and schedule protection should all tie back to earnings.",
              ]}
              action={
                canNavigate(`${routeBase}/performance`) ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`${routeBase}/performance`}>Open performance</Link>
                  </Button>
                ) : null
              }
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            icon: Wallet,
            label: "Pending payout",
            value: selectedBusiness.pendingPayout,
            note: "Waiting for the next payout cycle",
            tone: "blue" as const,
          },
          {
            icon: DollarSign,
            label: "Month to date",
            value: selectedBusiness.monthlyRevenue,
            note: "Revenue linked to this business context",
            tone: "green" as const,
          },
          {
            icon: CreditCard,
            label: "Average ticket",
            value: averageTicket,
            note: "Current provider average",
            tone: "amber" as const,
          },
          {
            icon: Landmark,
            label: "Top service",
            value: topService,
            note: "Strongest revenue mix right now",
            tone: "violet" as const,
          },
        ].map((metric) => (
          <ProviderMetricCard
            key={metric.label}
            icon={metric.icon}
            label={metric.label}
            value={metric.value}
            note={metric.note}
            tone={metric.tone}
            valueClassName={metric.label === "Top service" ? "text-xl sm:text-2xl leading-snug" : undefined}
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Revenue moments</CardTitle>
            <CardDescription>
              A provider should understand where the money is coming from, not just see a total.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {payoutMoments.map((item) => (
              <ProviderFeatureTile
                key={item.title}
                icon={Wallet}
                title={item.title}
                body={item.body}
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">What moves earnings upward</CardTitle>
            <CardDescription>
              Earnings should point toward controllable actions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                icon: Scissors,
                title: "Service mix",
                body: "Higher-value combinations like haircut + beard keep raising the average ticket.",
              },
              {
                icon: TrendingUp,
                title: "Rebooking rhythm",
                body: "Providers who lock in the next visit more consistently protect future revenue automatically.",
              },
              {
                icon: Wallet,
                title: "Recovered time",
                body: "Waitlist fills and quick replies matter because recovered openings become real earnings.",
              },
            ].map((item) => (
              <ProviderFeatureTile
                key={item.title}
                icon={item.icon}
                title={item.title}
                body={item.body}
              />
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
