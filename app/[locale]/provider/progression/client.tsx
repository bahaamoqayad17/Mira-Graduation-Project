"use client";

import {
  BadgeCheck,
  Crown,
  Milestone,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderInfoCard from "@/components/provider/ProviderInfoCard";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import type { ProviderPageData } from "@/lib/provider/mock-data";

const currentStatus = {
  tier: "Established Provider",
  progress: "72%",
  rank: "Top 28%",
  status: "Good Standing",
  lastAdvancement: "42 Days Ago",
};

const nextQualification = {
  tier: "Advanced Provider",
  required: "28%",
  timeline: "45 Days",
  confidence: "High",
  analysis:
    "Current trajectory indicates qualification requirements are likely to be achieved within the next 45 days.",
};

const remainingRequirements = [
  { label: "Retention Above 80%", current: "72%" },
  { label: "Fade Score Above 8.5", current: "7.2" },
  { label: "Guest Satisfaction Above 9.0", current: "9.2" },
  { label: "Complete 2 Training Modules", current: "1 of 3" },
];

const achievements = [
  "100 Guests Served",
  "1 Year Active",
  "90% Guest Satisfaction",
  "First Certification Completed",
];

const unlockedBenefits = {
  unlocked: [
    "Increased Marketplace Visibility",
    "Advanced Education Library",
    "Mentor Access",
  ],
  upcoming: [
    "Premium Marketplace Placement",
    "Mentor Eligibility",
    "Advanced Referral Access",
  ],
};

const futurePath = [
  "Established Provider",
  "Advanced Provider",
  "Elite Provider",
  "Mentor Provider",
  "Marketplace Leader",
];

export default function Client({ data }: { data: ProviderPageData }) {
  const { selectedBusiness } = data;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Qualification progress
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Where you stand, what is next, and what unlocks after that
        </h1>
        <p className="max-w-4xl text-base leading-7 text-muted-foreground">
          This section should answer “Where am I, and what do I need to do next?”
          The goal is measurable progression based on performance, consistency, guest
          experience, education, and contribution inside {selectedBusiness.name}.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className={`bg-gradient-to-br ${selectedBusiness.accentClass} border-b border-primary/10`}>
            <CardTitle className="text-2xl">Current status</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              Providers should always understand their current standing, next milestone,
              and how realistic the next jump looks right now.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: "Current tier", value: currentStatus.tier },
              { label: "Progress", value: currentStatus.progress },
              { label: "Marketplace rank", value: currentStatus.rank },
              { label: "Status", value: currentStatus.status },
              { label: "Last advancement", value: currentStatus.lastAdvancement },
            ].map((item) => (
              <ProviderInfoCard
                key={item.label}
                label={item.label}
                value={item.value}
                valueClassName="mt-3 text-xl font-semibold"
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Next qualification</CardTitle>
            <CardDescription>
              Show the next level, what remains, and how confident the system feels.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
              <p className="font-medium">{nextQualification.tier}</p>
              <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Progress required:</span>{" "}
                  {nextQualification.required}
                </p>
                <p>
                  <span className="font-medium text-foreground">Estimated timeline:</span>{" "}
                  {nextQualification.timeline}
                </p>
                <p>
                  <span className="font-medium text-foreground">Qualification confidence:</span>{" "}
                  {nextQualification.confidence}
                </p>
                <p>
                  <span className="font-medium text-foreground">Analysis:</span>{" "}
                  {nextQualification.analysis}
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="w-full">
              <Link href="/provider/development">Open development roadmap</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            icon: Crown,
            label: "Current tier",
            value: currentStatus.tier,
            note: "Where the provider stands right now",
            tone: "violet" as const,
          },
          {
            icon: TrendingUp,
            label: "Momentum",
            value: "+18%",
            note: "Qualification progress over the last 90 days",
            tone: "green" as const,
          },
          {
            icon: BadgeCheck,
            label: "Unlocked badges",
            value: "7",
            note: "Milestones already recognized in the journey",
            tone: "blue" as const,
          },
          {
            icon: Milestone,
            label: "Fastest path",
            value: "Fade quality",
            note: "The improvement path with the highest qualification lift",
            tone: "amber" as const,
          },
        ].map((metric) => (
          <ProviderMetricCard
            key={metric.label}
            icon={metric.icon}
            label={metric.label}
            value={metric.value}
            note={metric.note}
            tone={metric.tone}
            valueClassName={metric.label === "Current tier" || metric.label === "Fastest path" ? "text-xl sm:text-2xl leading-snug" : undefined}
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Requirements remaining</CardTitle>
            <CardDescription>
              Providers should understand exactly what is still blocking advancement.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {remainingRequirements.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{item.label}</p>
                  <Badge variant="outline" className="border-primary/25 bg-primary/5">
                    {item.current}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Achievements & milestones</CardTitle>
            <CardDescription>
              Progress should feel earned and visible.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {achievements.map((item) => (
              <div
                key={item}
                className="rounded-lg border border-border/70 bg-background/70 px-4 py-3 text-sm text-muted-foreground"
              >
                {item}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Unlocked benefits</CardTitle>
            <CardDescription>
              Growth should connect to real visibility, opportunity, and access.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
              <p className="font-medium">Unlocked</p>
              <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {unlockedBenefits.unlocked.map((item) => (
                  <p key={item}>• {item}</p>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
              <p className="font-medium">Upcoming unlocks</p>
              <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {unlockedBenefits.upcoming.map((item) => (
                  <p key={item}>• {item}</p>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Long-term progression</CardTitle>
            <CardDescription>
              Providers should understand the broader path inside the ecosystem.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {futurePath.map((item, index) => (
              <div
                key={item}
                className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
              >
                <div className="flex items-center gap-3">
                  {index < futurePath.length - 1 ? (
                    <Sparkles className="h-4 w-4 text-primary" />
                  ) : (
                    <Trophy className="h-4 w-4 text-primary" />
                  )}
                  <p className="font-medium">{item}</p>
                </div>
              </div>
            ))}
            <Button asChild variant="outline" className="w-full">
              <Link href="/provider/development">Open fastest advancement path</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
