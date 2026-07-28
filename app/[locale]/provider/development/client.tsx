"use client";

import {
  GraduationCap,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderGuidanceList from "@/components/provider/ProviderGuidanceList";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import type { ProviderPageData } from "@/lib/provider/mock-data";

const strengths = [
  {
    title: "Hospitality",
    score: "9.6",
    comparison: "Marketplace average: 8.8",
    analysis:
      "Guests consistently mention professionalism, comfort, and overall experience.",
    impact: "Strong contributor to retention and referrals.",
  },
  {
    title: "Consultation",
    score: "9.3",
    comparison: "Marketplace average: 8.5",
    analysis:
      "Guests frequently mention clear communication and personalized recommendations.",
    impact: "Strong contributor to trust and premium service conversion.",
  },
];

const improvementAreas = [
  {
    title: "Skin fade",
    score: "7.2",
    comparison: "Marketplace average: 8.4",
    impact: "Lower guest satisfaction and weaker first-time retention in this category.",
    recommendation: "Advanced Fade Fundamentals",
    expected: "+12% fade quality",
  },
  {
    title: "Rebooking conversations",
    score: "58%",
    comparison: "Marketplace average: 71%",
    impact: "Guests are still leaving without consistently locking the next appointment.",
    recommendation: "Checkout Optimization Training",
    expected: "+15% rebooking conversion",
  },
];

const educationRecommendations = [
  {
    title: "Advanced Fade Fundamentals",
    reason: "Lowest-rated technical category",
    outcome: "Improved guest satisfaction and qualification progress",
    impact: "+8% qualification impact",
    action: "Open course",
  },
  {
    title: "Advanced Consultation Systems",
    reason: "Build on an existing strength",
    outcome: "Expand premium guest experience and trust",
    impact: "Stronger premium conversion",
    action: "Open course",
  },
];

const mentors = [
  {
    name: "Mike Rodriguez",
    specialty: "Fade Score: 9.7 | Marketplace rank: Top 5%",
    options: "Coaching, shadow session, skill review",
    reason: "Highest-rated fade performance in marketplace",
  },
  {
    name: "Sarah P.",
    specialty: "Retention Score: 91% | Marketplace rank: Top 3%",
    options: "Retention coaching, guest experience review",
    reason: "Industry-leading retention performance",
  },
];

const aiPlan = {
  primary: "Technical consistency",
  plan: [
    "Complete Fade Fundamentals",
    "Attend one mentor session",
    "Increase fade score from 7.2 to 8.5",
  ],
  timeline: "45 Days",
};

export default function Client({ data }: { data: ProviderPageData }) {
  const { profile, selectedBusiness } = data;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Development & growth
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          A personal coach, mentor, and growth system
        </h1>
        <p className="max-w-4xl text-base leading-7 text-muted-foreground">
          This page should answer “How do I get better?” It should identify strengths,
          weaknesses, opportunities, education pathways, mentorship options, and a
          structured AI development plan for {profile.name} inside {selectedBusiness.name}.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className={`bg-gradient-to-br ${selectedBusiness.accentClass} border-b border-primary/10`}>
            <CardTitle className="text-2xl">Development engine</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              Most providers know when something feels off. This section should explain
              what needs improvement, why it matters, how to improve it, and who can help.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <ProviderMetricCard
              icon={GraduationCap}
              label="Active focus"
              value="Rebooking"
              note="Main area where the next development gains should come from"
              tone="blue"
              valueClassName="text-xl sm:text-2xl leading-snug"
            />
            <ProviderMetricCard
              icon={Users}
              label="Primary weakness"
              value="Fade quality"
              note="The clearest skill category still limiting advancement"
              tone="amber"
              valueClassName="text-xl sm:text-2xl leading-snug"
            />
            <ProviderMetricCard
              icon={GraduationCap}
              label="Growth confidence"
              value="High"
              note="Current learning path shows strong improvement potential"
              tone="green"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">What growth should do</CardTitle>
            <CardDescription>
              Development should connect insight to a practical path forward.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProviderGuidanceList
              items={[
                "Identify strongest categories",
                "Explain weakest categories",
                "Recommend education",
                "Connect the provider with mentors",
              ]}
              action={
                <Button asChild variant="outline" className="w-full">
                  <Link href="/provider/progression">Open qualification roadmap</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Strength analysis</CardTitle>
            <CardDescription>
              Show where the provider is already performing at a high level.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {strengths.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{item.title}</p>
                  <Badge variant="outline" className="border-primary/25 bg-primary/5">
                    {item.score}
                  </Badge>
                </div>
                <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground">Marketplace:</span>{" "}
                    {item.comparison}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Analysis:</span> {item.analysis}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Impact:</span> {item.impact}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Improvement analysis</CardTitle>
            <CardDescription>
              Focus on the places where improvement creates the greatest lift.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {improvementAreas.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{item.title}</p>
                  <Badge variant="outline" className="border-primary/25 bg-primary/5">
                    {item.score}
                  </Badge>
                </div>
                <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground">Marketplace:</span>{" "}
                    {item.comparison}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Impact:</span> {item.impact}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Recommendation:</span>{" "}
                    {item.recommendation}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Expected improvement:</span>{" "}
                    {item.expected}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Education recommendations</CardTitle>
            <CardDescription>
              Education should be recommended from actual performance data.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {educationRecommendations.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
              >
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-primary" />
                  <p className="font-medium">{item.title}</p>
                </div>
                <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground">Reason:</span> {item.reason}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Expected outcome:</span>{" "}
                    {item.outcome}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Estimated impact:</span>{" "}
                    {item.impact}
                  </p>
                </div>
                <Button size="sm" variant="outline" className="mt-4">
                  {item.action}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Mentor recommendations</CardTitle>
            <CardDescription>
              Connect providers to people performing exceptionally well in the category that matters.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {mentors.map((item) => (
              <div
                key={item.name}
                className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
              >
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <p className="font-medium">{item.name}</p>
                </div>
                <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                  <p>{item.specialty}</p>
                  <p>
                    <span className="font-medium text-foreground">Support:</span> {item.options}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Why recommended:</span>{" "}
                    {item.reason}
                  </p>
                </div>
                <Button size="sm" variant="outline" className="mt-4">
                  Request introduction
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">AI development plan</CardTitle>
          <CardDescription>
            A structured path forward based on actual performance signals.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
          <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
            <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
              Primary opportunity
            </p>
            <p className="mt-2 text-2xl font-semibold">{aiPlan.primary}</p>
            <div className="mt-4 space-y-2 text-sm leading-6 text-muted-foreground">
              {aiPlan.plan.map((step) => (
                <p key={step}>• {step}</p>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
            <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
              Estimated completion
            </p>
            <p className="mt-2 text-2xl font-semibold">{aiPlan.timeline}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href="/provider/progression">Track qualification impact</Link>
              </Button>
              <Button variant="outline">Open full plan</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
