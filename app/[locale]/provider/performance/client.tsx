"use client";

import {
  ArrowUpRight,
  Gauge,
  MessageCircleMore,
  RefreshCcw,
  Scissors,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderGuidanceList from "@/components/provider/ProviderGuidanceList";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import ProviderStatBox from "@/components/provider/ProviderStatBox";
import type { ProviderPageData } from "@/lib/provider/mock-data";

const metricDeepDive = [
  {
    label: "Retention rate",
    current: "72%",
    previous: "76%",
    change: "-4%",
    marketplace: "81%",
    history: "Provider 90-day average: 75%",
    analysis:
      "Retention decline is primarily happening among first-time guests who are not returning quickly enough.",
    recommendation: "Focus on consultation quality and the rebooking moment before checkout.",
    actions: [
      { label: "Open guest intelligence", href: "/provider/guests" },
      { label: "Open training", href: "/provider/development" },
    ],
  },
  {
    label: "Rebooking rate",
    current: "68%",
    previous: "61%",
    change: "+7%",
    marketplace: "64%",
    history: "Provider 90-day average: 63%",
    analysis:
      "Improvement is being supported by MIRA-assisted rebooking prompts and more structured checkout timing.",
    recommendation: "Continue the current process and use it more consistently with first-time guests.",
    actions: [
      { label: "Review guest signals", href: "/provider/guests" },
      { label: "Open development plan", href: "/provider/development" },
    ],
  },
  {
    label: "Guest satisfaction",
    current: "9.2",
    previous: "8.8",
    change: "+0.4",
    marketplace: "8.7",
    history: "Provider 90-day average: 8.9",
    analysis:
      "Guests consistently rate communication, professionalism, and hospitality highly.",
    recommendation: "Maintain the same guest experience standards and use them as a growth strength.",
    actions: [
      { label: "View strengths", href: "/provider/development" },
      { label: "Track progression", href: "/provider/progression" },
    ],
  },
  {
    label: "Revenue per guest",
    current: "$94",
    previous: "$89",
    change: "+$5",
    marketplace: "$78",
    history: "Provider 90-day average: $87",
    analysis:
      "The current service mix is converting well into higher-value combinations, especially haircut + beard.",
    recommendation: "Continue premium service pairing and improve the consistency of those offers.",
    actions: [
      { label: "Open earnings", href: "/provider/earnings" },
      { label: "View service mix", href: "/provider/services" },
    ],
  },
  {
    label: "Utilization rate",
    current: "82%",
    previous: "79%",
    change: "+3%",
    marketplace: "76%",
    history: "Provider 90-day average: 80%",
    analysis:
      "Schedule occupancy is strong overall, but Thursday remains the weakest day compared with peers.",
    recommendation: "Use evening availability and recovery workflows to strengthen low-demand pockets.",
    actions: [
      { label: "Open schedule", href: "/provider/schedule" },
      { label: "Launch recovery", href: "/provider/recovery" },
    ],
  },
  {
    label: "Cancellation rate",
    current: "8%",
    previous: "7%",
    change: "+1%",
    marketplace: "6%",
    history: "Provider 90-day average: 7%",
    analysis:
      "Most cancellations are happening inside the last 24 hours, creating avoidable revenue leakage.",
    recommendation: "Monitor repeat patterns and keep automated recovery workflows running quickly.",
    actions: [
      { label: "Review recovery", href: "/provider/recovery" },
      { label: "Open guests", href: "/provider/guests" },
    ],
  },
];

const miraImpact = [
  { label: "Revenue recovered", value: "$1,240" },
  { label: "Appointments recovered", value: "14" },
  { label: "Retention outreach sent", value: "37" },
  { label: "Rebookings generated", value: "22" },
  { label: "Waitlist openings filled", value: "11" },
  { label: "Guest conversations managed", value: "1,482" },
];

export default function Client({ data }: { data: ProviderPageData }) {
  const { selectedBusiness, performanceHighlights } = data;

  const scoreCards = performanceHighlights.map((item, index) => {
    const icons = [RefreshCcw, ArrowUpRight, MessageCircleMore, Scissors];
    const Icon = icons[index] ?? Gauge;
    return { ...item, Icon };
  });

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Performance snapshot
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Long-term scoreboard with real context
        </h1>
        <p className="max-w-4xl text-base leading-7 text-muted-foreground">
          This section should answer “How am I doing?” Every major metric should
          include current value, previous value, change, marketplace comparison,
          historical average, analysis, recommendation, and a next action inside{" "}
          {selectedBusiness.name}.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className={`bg-gradient-to-br ${selectedBusiness.accentClass} border-b border-primary/10`}>
            <CardTitle className="text-2xl">Performance philosophy</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              No metric should exist without context. No context should exist without
              recommendation. No recommendation should exist without action.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <ProviderStatBox label="Overall health" value="8.6 / 10" />
            <ProviderStatBox label="Best strength" value="Hospitality" />
            <ProviderStatBox label="Primary bottleneck" value="First-visit retention" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">What MIRA should answer</CardTitle>
            <CardDescription>
              The provider should never need to guess why a score changed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProviderGuidanceList
              items={[
                "What improved?",
                "What declined?",
                "How do I compare to peers?",
                "What should I do next?",
              ]}
              action={
                <Button asChild variant="outline" className="w-full">
                  <Link href="/provider/development">Open growth plan</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {scoreCards.map((item) => (
          <ProviderMetricCard
            key={item.label}
            icon={item.Icon}
            label={item.label}
            value={item.value}
            badgeText={item.label === "Repeat guest rate" ? "Retention signal" : item.label === "Rebooking rate" ? "Checkout signal" : item.label === "Average reply time" ? "Conversation speed" : "Service mix"}
            tone={
              item.label === "Repeat guest rate"
                ? "blue"
                : item.label === "Rebooking rate"
                  ? "green"
                  : item.label === "Average reply time"
                    ? "amber"
                    : "violet"
            }
          />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Core metric intelligence</CardTitle>
          <CardDescription>
            Each metric below follows the same pattern: score, comparison, history, analysis, recommendation, action.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 xl:grid-cols-2">
          {metricDeepDive.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium">{item.label}</p>
                <span className="text-sm font-semibold text-primary">{item.current}</span>
              </div>
              <div className="mt-4 space-y-2 text-sm leading-6 text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Previous:</span> {item.previous}
                </p>
                <p>
                  <span className="font-medium text-foreground">Change:</span> {item.change}
                </p>
                <p>
                  <span className="font-medium text-foreground">Marketplace:</span> {item.marketplace}
                </p>
                <p>
                  <span className="font-medium text-foreground">History:</span> {item.history}
                </p>
                <p>
                  <span className="font-medium text-foreground">Analysis:</span> {item.analysis}
                </p>
                <p>
                  <span className="font-medium text-foreground">Recommendation:</span>{" "}
                  {item.recommendation}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {item.actions.map((action) => (
                  <Button key={action.label} asChild size="sm" variant="outline">
                    <Link href={action.href}>{action.label}</Link>
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Growth signals</CardTitle>
            <CardDescription>
              The strongest and weakest patterns should be easy to understand at a glance.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                title: "Best-performing window",
                body: "Friday after 2 PM keeps the strongest close rate and the cleanest guest acceptance pattern.",
                state: "high yield",
              },
              {
                title: "Best service mix",
                body: "Haircut + beard remains the cleanest path to stronger average ticket size.",
                state: "service mix",
              },
              {
                title: "Technical watch area",
                body: "Fade quality is still the clearest technical category with room to improve.",
                state: "development",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{item.title}</p>
                  <span className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
                    {item.state}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">MIRA performance impact</CardTitle>
            <CardDescription>
              This helps providers understand how MIRA is contributing to growth and daily operation.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {miraImpact.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
              >
                <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-2 text-2xl font-semibold">{item.value}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
