"use client";

import { BriefcaseBusiness, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import ProviderGuidanceList from "@/components/provider/ProviderGuidanceList";
import ProviderInfoCard from "@/components/provider/ProviderInfoCard";
import type { ProviderPageData } from "@/lib/provider/mock-data";

export default function Client({ data }: { data: ProviderPageData }) {
  const { profile, businesses, selectedBusiness } = data;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Profile
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Your provider identity across businesses
        </h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This page should stay personal. The provider manages who they are, how they
          appear, and how that identity follows them across multiple business contexts
          without drifting into owner-level settings.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="overflow-hidden">
          <CardHeader className={`bg-gradient-to-br ${selectedBusiness.accentClass} border-b border-primary/10`}>
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border border-border bg-background/70">
                <AvatarFallback className="text-lg font-semibold">{profile.initials}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-2xl">{profile.name}</CardTitle>
                <CardDescription className="text-base">{profile.title}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            {[
              { icon: Mail, label: "Email", value: profile.email },
              { icon: Phone, label: "Mobile", value: profile.mobileNumber },
              { icon: ShieldCheck, label: "Current business", value: selectedBusiness.name },
            ].map((item) => (
              <ProviderInfoCard key={item.label} {...item} />
            ))}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Professional positioning</CardTitle>
              <CardDescription>This should influence how the provider appears in business and guest-facing contexts.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ProviderInfoCard label="Title" value={profile.title} />
              <ProviderInfoCard
                label="Bio"
                value={profile.bio}
                valueClassName="mt-2 text-sm leading-7 text-muted-foreground"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BriefcaseBusiness className="h-4 w-4 text-primary" />
                <CardTitle className="text-xl">Business memberships</CardTitle>
              </div>
              <CardDescription>The provider identity can live across multiple businesses.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {businesses.map((business) => (
                <div key={business.id} className={`rounded-lg border px-4 py-4 ${business.id === selectedBusiness.id ? "border-primary/35 bg-primary/5" : "border-border/70 bg-background/70"}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{business.name}</p>
                      <p className="text-sm text-muted-foreground">{business.location}</p>
                    </div>
                    <span className="text-xs uppercase tracking-[0.22em] text-muted-foreground">{business.roleLabel}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-primary" />
                <CardTitle className="text-xl">Profile direction</CardTitle>
              </div>
              <CardDescription>This page should stay about the person, not the whole company.</CardDescription>
            </CardHeader>
            <CardContent>
              <ProviderGuidanceList
                items={[
                  "Keep provider identity separate from owner billing and business settings.",
                  "Let the provider understand where they work and how they appear in each context.",
                  "Future profile controls can include profile image, guest-facing bio, and notification preferences.",
                ]}
                action={
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/provider/settings">Open profile settings</Link>
                  </Button>
                }
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
