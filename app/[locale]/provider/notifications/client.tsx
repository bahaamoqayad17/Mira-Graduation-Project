"use client";

import { AlertCircle, BellRing, CalendarClock, MessageSquareMore, Wallet } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderGuidanceList from "@/components/provider/ProviderGuidanceList";
import ProviderInfoCard from "@/components/provider/ProviderInfoCard";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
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
  const { notifications } = data;
  const canOpenSettings =
    !availableRoutes || availableRoutes.includes(`${routeBase}/settings`);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Notifications
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          The alerts that should actually bring you back in
        </h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This page should stay operational. Providers do not need every system ping.
          They need the updates that affect their schedule, guests, conversations, and payout visibility.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className="border-b border-primary/10">
            <CardTitle className="text-2xl">Notification signal</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              The provider notification layer should focus on useful interruption, not inbox clutter.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <ProviderInfoCard label="Unread" value={String(notifications.length)} valueClassName="mt-3 text-3xl font-semibold" />
            <ProviderInfoCard
              label="Critical"
              value={String(notifications.filter((item) => item.priority === "high").length)}
              valueClassName="mt-3 text-3xl font-semibold"
            />
            <ProviderInfoCard label="Schedule-related" value="2" valueClassName="mt-3 text-3xl font-semibold" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Notification rules</CardTitle>
            <CardDescription>Keep this page scoped to useful interruption.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProviderGuidanceList
              items={[
                "Notify for late arrivals, urgent guest replies, and recovery opportunities.",
                "Keep low-value system noise out of the provider experience.",
                "The full page should act as a longer-form version of the bell drawer, not a different product.",
              ]}
              action={
                canOpenSettings ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`${routeBase}/settings`}>Open notification settings</Link>
                  </Button>
                ) : null
              }
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: BellRing, label: "Unread", value: `${notifications.length}`, note: "Visible alerts in this prototype", tone: "blue" as const },
          { icon: AlertCircle, label: "Critical", value: `${notifications.filter((item) => item.priority === "high").length}`, note: "Needs attention quickly", tone: "rose" as const },
          { icon: CalendarClock, label: "Schedule-related", value: "2", note: "Booking and timing changes", tone: "amber" as const },
          { icon: Wallet, label: "Financial", value: "1", note: "Payout or earning-related updates", tone: "green" as const },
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

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Notification stream</CardTitle>
            <CardDescription>A full-page destination for provider alert history.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {notifications.map((notification) => (
              <div key={notification.id} className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{notification.title}</p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{notification.body}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">{notification.priority}</p>
                    <p className="mt-2 text-sm text-muted-foreground">{notification.time}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <MessageSquareMore className="h-4 w-4 text-primary" />
              <CardTitle className="text-xl">Provider notification direction</CardTitle>
            </div>
            <CardDescription>Keep the alert model supportive and focused.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProviderGuidanceList
              items={[
                "Important alerts should route the provider back into the right page, not just create more reading.",
                "Schedule and conversation alerts should stay more prominent than passive system updates.",
                "The tone should feel calm and useful, not noisy or alarmist.",
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
