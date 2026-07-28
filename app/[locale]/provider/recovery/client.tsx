"use client";

import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CircleCheckBig,
  MessageSquareShare,
  TimerReset,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderFeatureTile from "@/components/provider/ProviderFeatureTile";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import ProviderStatBox from "@/components/provider/ProviderStatBox";
import type { ProviderPageData } from "@/lib/provider/mock-data";

const openOpportunities = [
  {
    title: "Friday 2 PM cancellation",
    revenue: "$85",
    guests: ["Mike S.", "Anthony R.", "Jason P."],
    analysis:
      "This opening matches both preferred-time and preferred-provider behavior for multiple waitlist guests.",
    recommendation: "Launch the recovery flow immediately before the value of the slot decays.",
    action: "Fill opening",
  },
  {
    title: "Tomorrow 11:30 AM opening",
    revenue: "$50",
    guests: ["Elena T.", "Chris M."],
    analysis:
      "This slot is more likely to convert through a direct personal-time match than a generic blast.",
    recommendation: "Offer the appointment to the best-fit guest first.",
    action: "Notify waitlist",
  },
];

const waitlistIntelligence = [
  {
    title: "Preferred time match",
    body: "Sarah Lopez usually accepts afternoon openings after 2 PM and responds quickly to direct SMS outreach.",
  },
  {
    title: "Preferred provider match",
    body: "Anthony R. is more likely to reclaim an opening when it is clearly tied to this provider, not just the business.",
  },
  {
    title: "Ideal schedule replacement",
    body: "Jason P. is a stronger replacement for haircut + beard blocks than shorter single-service openings.",
  },
];

const actionFramework = [
  {
    title: "Automatic action",
    body: "MIRA can identify the opening, choose the strongest guest match, launch outreach, and monitor the outcome without provider involvement.",
  },
  {
    title: "Pending action",
    body: "Human review should only appear when there is low confidence, conflicting information, or policy-sensitive edge cases.",
  },
  {
    title: "Outcome tracking",
    body: "Every recovery flow should track opportunity, action taken, guest response, conversion result, and revenue impact.",
  },
];

export default function Client({ data }: { data: ProviderPageData }) {
  const { selectedBusiness, conversations, schedule } = data;
  const holdingSlots = schedule.filter((slot) => slot.status === "Holding").length;
  const waitingThreads = conversations.filter((item) => item.status === "waiting").length;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Revenue recovery center
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Protect the opening before it becomes lost revenue
        </h1>
        <p className="max-w-4xl text-base leading-7 text-muted-foreground">
          Recovery should make missed time feel actionable. The provider should understand
          what opened up, what it is worth, who the best-fit guests are, what MIRA already did,
          and whether anything actually needs review inside {selectedBusiness.name}.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className={`bg-gradient-to-br ${selectedBusiness.accentClass} border-b border-primary/10`}>
            <CardTitle className="text-2xl">Open opportunities</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              Each recovery opportunity should include potential value, recommended guests, analysis, and a direct action.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <ProviderStatBox label="Open opportunities" value={String(openOpportunities.length)} />
            <ProviderStatBox label="Schedule gaps" value={String(holdingSlots)} />
            <ProviderStatBox label="At-risk threads" value={String(waitingThreads)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Waitlist intelligence</CardTitle>
            <CardDescription>
              MIRA should match openings by time, provider, and service fit.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {waitlistIntelligence.map((item) => (
              <ProviderFeatureTile
                key={item.title}
                icon={MessageSquareShare}
                title={item.title}
                body={item.body}
              />
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Opportunity queue</CardTitle>
          <CardDescription>
            Recovery opportunities should explain the value, the fit, and the next action clearly.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 xl:grid-cols-2">
          {openOpportunities.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium">{item.title}</p>
                <Badge variant="outline" className="border-primary/25 bg-primary/5">
                  {item.revenue}
                </Badge>
              </div>
              <div className="mt-4 space-y-2 text-sm leading-6 text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Recommended guests:</span>{" "}
                  {item.guests.join(", ")}
                </p>
                <p>
                  <span className="font-medium text-foreground">Analysis:</span> {item.analysis}
                </p>
                <p>
                  <span className="font-medium text-foreground">Recommendation:</span>{" "}
                  {item.recommendation}
                </p>
              </div>
              <Button size="sm" variant="outline" className="mt-4">
                {item.action}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Recovery performance</CardTitle>
            <CardDescription>
              Recovery should show both revenue saved and the speed or quality of conversion.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                icon: CalendarClock,
                label: "Open recovery slots",
                value: `${holdingSlots + 2}`,
                note: "Windows still worth protecting this week",
                tone: "amber" as const,
              },
              {
                icon: CircleCheckBig,
                label: "Recovered this week",
                value: "$225",
                note: "Revenue already saved through same-day fills",
                tone: "green" as const,
              },
              {
                icon: TimerReset,
                label: "Average claim speed",
                value: "6 min",
                note: "How quickly recovery offers are being accepted",
                tone: "blue" as const,
              },
              {
                icon: Users,
                label: "Waitlist matches",
                value: "3",
                note: "Best-fit guests ready for current openings",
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
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Action intelligence framework</CardTitle>
            <CardDescription>
              Recovery should make the difference between automatic and pending actions obvious.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {actionFramework.map((item) => (
              <ProviderFeatureTile
                key={item.title}
                icon={
                  item.title === "Automatic action"
                    ? ArrowRight
                    : item.title === "Pending action"
                      ? AlertTriangle
                      : MessageSquareShare
                }
                title={item.title}
                body={item.body}
              />
            ))}
            <Button asChild variant="outline" className="w-full">
              <Link href="/provider/conversations">Open recovery-related conversations</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
