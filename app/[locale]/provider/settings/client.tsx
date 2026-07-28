"use client";

import { BellRing, Eye, Settings2, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderFeatureTile from "@/components/provider/ProviderFeatureTile";
import ProviderGuidanceList from "@/components/provider/ProviderGuidanceList";
import type { ProviderPageData } from "@/lib/provider/mock-data";

export default function Client({ data }: { data: ProviderPageData }) {
  void data;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Settings
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Only the settings a provider should actually control
        </h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This page should stay intentionally narrow. Providers manage their personal
          preferences, notification behavior, and visibility defaults, not global business configuration.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className="border-b border-primary/10">
            <CardTitle className="text-2xl">Provider settings scope</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              Settings should focus on personal workflow, notification behavior, visibility,
              and safety, without drifting into owner territory.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
            {[
              { icon: Settings2, title: "Working preferences", body: "Control spacing, booking buffers, and the rhythm you want the day to follow." },
              { icon: BellRing, title: "Notification preferences", body: "Choose what should interrupt you and what can stay quiet in the background." },
              { icon: Eye, title: "Visibility settings", body: "Manage how your profile and provider identity appear across assigned businesses." },
              { icon: ShieldCheck, title: "Access and safety", body: "Security-related controls that belong to the provider personally, not the owner." },
            ].map((item) => (
              <ProviderFeatureTile key={item.title} {...item} />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Guardrails</CardTitle>
            <CardDescription>This page should not drift into owner territory.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProviderGuidanceList
              items={[
                "Keep business billing, staff permissions, and global configuration out of the provider view.",
                "Keep the page focused on personal workflow, notification, and identity preferences.",
              ]}
              action={
                <Button asChild variant="outline" className="w-full">
                  <Link href="/provider/help">Open help</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
