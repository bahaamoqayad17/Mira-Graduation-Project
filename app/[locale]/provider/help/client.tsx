"use client";

import { CircleHelp, FileWarning, MessageSquareWarning, ShieldAlert, Upload } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderFeatureTile from "@/components/provider/ProviderFeatureTile";
import ProviderGuidanceList from "@/components/provider/ProviderGuidanceList";
import type { ProviderPageData } from "@/lib/provider/mock-data";

export default function Client({ data }: { data: ProviderPageData }) {
  const { selectedBusiness } = data;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Help
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          A calm place to get unstuck
        </h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          The provider help surface should prioritize immediate clarity: what happened,
          where to report it, and how to get human support without making the provider
          hunt through the dashboard.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className="border-b border-primary/10">
            <CardTitle className="text-2xl">Support starting point</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              Help should feel practical, fast, and contextual. Support should already know
              this issue is happening inside {selectedBusiness.name}.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
            {[
              { icon: FileWarning, title: "Booking issue", body: "Report a mismatch, slot problem, or appointment state that does not look right." },
              { icon: MessageSquareWarning, title: "Conversation issue", body: "Flag a thread where MIRA replied poorly, missed context, or needs review." },
              { icon: ShieldAlert, title: "Availability issue", body: "Fix blocked time, open hours, or schedule behavior that is interfering with your day." },
              { icon: Upload, title: "Send proof fast", body: "Attach screenshots or a short recording so support can understand the problem quickly." },
            ].map((item) => (
              <ProviderFeatureTile key={item.title} {...item} />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CircleHelp className="h-4 w-4 text-primary" />
              <CardTitle className="text-xl">Support flow direction</CardTitle>
            </div>
            <CardDescription>The provider help page should feel practical, not like documentation.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProviderGuidanceList
              items={[
                "Let the provider describe what happened in plain language.",
                "Let them attach screenshots or a short recording to show the issue.",
                "Keep the selected business context visible so support knows where the issue happened.",
                "Make ticket status easy to understand without forcing the provider into a separate admin-style view.",
              ]}
              action={
                <Button asChild variant="outline" className="w-full">
                  <Link href="/provider/notifications">Open notifications</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
