"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Loader2,
  MessageSquare,
  RotateCcw,
  Settings2,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import DemoHero from "@/components/demo/shared/DemoHero";
import DemoQuickNav from "@/components/demo/shared/DemoQuickNav";
import DemoSectionCard from "@/components/demo/shared/DemoSectionCard";
import DemoStatsGrid from "@/components/demo/shared/DemoStatsGrid";
import DemoEmptyState from "@/components/demo/shared/DemoEmptyState";
import {
  getBusinessBookingsDemo,
  getBusinessConversationsDemo,
  getBusinessCustomersDemo,
  getBusinessOverviewDemo,
  getBusinessRevenueDemo,
  getBusinessSettingsDemo,
  getBusinessWaitlistDemo,
  useDemoStore,
} from "@/lib/demo";

type DemoBusinessClientProps = {
  locale: string;
};

const sleep = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

const toDisplayTime = (value: string, locale: string, timeZone: string) =>
  new Date(value).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });

export default function DemoBusinessClient({ locale }: DemoBusinessClientProps) {
  const { session, hydrated, updateSession, resetSession } = useDemoStore();
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const pageData = useMemo(() => {
    if (!session) return null;

    return {
      overview: getBusinessOverviewDemo(locale, session.business),
      bookings: getBusinessBookingsDemo(locale, session.business),
      conversations: getBusinessConversationsDemo(session.business),
      waitlist: getBusinessWaitlistDemo(locale, session.business),
      customers: getBusinessCustomersDemo(locale, session.business),
      revenue: getBusinessRevenueDemo(locale, session.business),
      settings: getBusinessSettingsDemo(session.business),
    };
  }, [locale, session]);

  const conversationSummary = pageData?.conversations.summary;
  const waitlistSummary = pageData?.waitlist.summary;

  const demoStats = useMemo(() => {
    if (!pageData) return [];

    return [
      pageData.overview.stats[0],
      {
        ...pageData.overview.stats[1],
        value: pageData.bookings.bookings
          .filter((item) => item.status === "completed")
          .length.toString(),
      },
      {
        ...pageData.overview.stats[2],
        value: String(pageData.conversations.summary.active),
      },
      {
        ...pageData.overview.stats[3],
        value: String(
          pageData.waitlist.summary.readyNow + pageData.waitlist.summary.holding,
        ),
      },
    ];
  }, [pageData]);

  const resetDemo = () => {
    resetSession();
    setBusyAction(null);
    toast.success("Business demo reset.");
  };

  const resolveConversation = async () => {
    if (!session) return;

    const target = session.business.conversations.find(
      (item) => item.status === "open" || item.status === "waiting",
    );
    if (!target) return;
    const targetConversation = pageData?.conversations.conversations.find(
      (item) => item.id === target.id,
    );

    setBusyAction(`conversation:${target.id}`);
    await sleep(700);
    updateSession((current) => ({
      ...current,
      business: {
        ...current.business,
        conversations: current.business.conversations.map((item) =>
          item.id === target.id
            ? { ...item, status: "resolved", unreadCount: 0 }
            : item,
        ),
      },
    }));
    setBusyAction(null);
    toast.success(
      `Resolved ${(targetConversation?.customerName ?? "the guest")}'s thread.`,
    );
  };

  const fillWaitlistSlot = async () => {
    if (!session) return;

    const target = session.business.waitlist.find(
      (item) => item.status === "active" || item.status === "matched",
    );
    if (!target) return;
    const targetWaitlistEntry = pageData?.waitlist.entries.find(
      (item) => item.id === target.id,
    );

    setBusyAction(`waitlist:${target.id}`);
    await sleep(900);
    updateSession((current) => ({
      ...current,
      business: {
        ...current.business,
        waitlist: current.business.waitlist.map((item) =>
          item.id === target.id ? { ...item, status: "filled" } : item,
        ),
      },
    }));
    setBusyAction(null);
    toast.success(
      `Filled the opening for ${targetWaitlistEntry?.customerName ?? "the guest"}.`,
    );
  };

  const quickNavItems = [
    { label: "Overview", href: "/demo/business", active: true },
    { label: "Bookings", href: "/demo/business/bookings" },
    { label: "Conversations", href: "/demo/business/conversations" },
    { label: "Waitlist", href: "/demo/business/waitlist" },
    { label: "Revenue", href: "/demo/business/revenue" },
    { label: "Customers", href: "/demo/business/customers" },
    { label: "Settings", href: "/demo/business/settings" },
  ];

  if (!hydrated || !pageData || !conversationSummary || !waitlistSummary) {
    return (
      <div className="space-y-6">
        <div className="h-36 rounded-3xl border border-border/70 bg-card/40" />
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="h-64 rounded-3xl border border-border/70 bg-card/40" />
          <div className="h-64 rounded-3xl border border-border/70 bg-card/40" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <DemoHero
        badge="Business demo"
        title={pageData.overview.hero.title}
        description={pageData.overview.hero.description}
        aside={<DemoQuickNav title="Demo surfaces" items={quickNavItems} />}
      />

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="border-primary/20">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-2">
                <CardTitle className="text-2xl">
                  What this mock world is showing
                </CardTitle>
                <CardDescription className="text-base leading-7">
                  {pageData.overview.hero.headline}
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={resetDemo} className="gap-2">
                <RotateCcw className="h-4 w-4" />
                Reset demo
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <DemoStatsGrid stats={demoStats} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weekly focus</CardTitle>
            <CardDescription className="text-base leading-7">
              {pageData.overview.hero.weeklyFocus}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Providers configured:{" "}
              <span className="font-medium text-foreground">
                {pageData.settings.providerCount}
              </span>
            </p>
            <p>
              Enabled services:{" "}
              <span className="font-medium text-foreground">
                {pageData.settings.enabledServices}
              </span>
            </p>
            <p>
              Average response rate:{" "}
              <span className="font-medium text-foreground">
                {pageData.settings.averageResponseRate}
              </span>
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <DemoSectionCard
          title="Bookings"
          icon={CalendarDays}
          description={`Confirmed: ${pageData.bookings.bookings.filter((item) => item.status === "confirmed").length} / Completed: ${pageData.bookings.bookings.filter((item) => item.status === "completed").length} / Checked in: ${pageData.bookings.bookings.filter((item) => item.status === "checked_in").length}`}
        >
          {pageData.bookings.bookings.length === 0 ? (
            <DemoEmptyState
              title="No demo bookings left."
              description="Reset the demo to replay the booking flow from the start."
            />
          ) : (
            <div className="space-y-3">
              {pageData.bookings.bookings.slice(0, 4).map((booking) => (
                <div
                  key={booking.id}
                  className="rounded-lg border border-border/70 p-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium">{booking.customerName}</span>
                    <span className="text-muted-foreground">
                      {toDisplayTime(
                        booking.startsAt,
                        locale,
                        pageData.overview.business.timezone,
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {booking.serviceName} / {booking.amountLabel}
                  </p>
                </div>
              ))}
            </div>
          )}
        </DemoSectionCard>

        <DemoSectionCard
          title="Conversations"
          icon={MessageSquare}
          description={`Active: ${conversationSummary.active} / Waiting: ${conversationSummary.waiting} / Booked: ${conversationSummary.booked}`}
        >
          <div className="space-y-3">
            <Button
              variant="outline"
              size="sm"
              onClick={resolveConversation}
              disabled={
                busyAction?.startsWith("conversation:") ||
                conversationSummary.active + conversationSummary.waiting === 0
              }
              className="gap-2"
            >
              {busyAction?.startsWith("conversation:") ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Resolve next thread
            </Button>

            {conversationSummary.active + conversationSummary.waiting === 0 ? (
              <DemoEmptyState
                title="The queue is clear."
                description="Every open or waiting conversation in the demo has been resolved."
              />
            ) : null}

            {pageData.conversations.conversations.slice(0, 3).map((conversation) => (
              <div
                key={conversation.id}
                className="rounded-lg border border-border/70 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{conversation.customerName}</span>
                  <span className="text-muted-foreground capitalize">
                    {conversation.statusLabel}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-muted-foreground">
                  {conversation.preview}
                </p>
              </div>
            ))}
          </div>
        </DemoSectionCard>

        <DemoSectionCard
          title="Waitlist"
          icon={Users}
          description={`Ready now: ${waitlistSummary.readyNow} / Holding: ${waitlistSummary.holding} / Converted: ${waitlistSummary.converted}`}
        >
          <div className="space-y-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fillWaitlistSlot}
              disabled={
                busyAction?.startsWith("waitlist:") ||
                waitlistSummary.readyNow + waitlistSummary.holding === 0
              }
              className="gap-2"
            >
              {busyAction?.startsWith("waitlist:") ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Fill next opening
            </Button>

            {waitlistSummary.readyNow + waitlistSummary.holding === 0 ? (
              <DemoEmptyState
                title="No open waitlist opportunities."
                description="The current demo waitlist has already been worked through."
              />
            ) : null}

            {pageData.waitlist.entries.slice(0, 3).map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border border-border/70 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{entry.customerName}</span>
                  <span className="text-primary">{entry.fitScore}% fit</span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {entry.requestedServiceName} / {entry.preferredWindow}
                </p>
              </div>
            ))}
          </div>
        </DemoSectionCard>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr_0.9fr]">
        <DemoSectionCard
          title="Revenue"
          icon={TrendingUp}
          description={`Total: ${pageData.revenue.summary.totalRevenue} / Avg ticket: ${pageData.revenue.summary.averageTicket}`}
        >
          <div className="space-y-3">
            {pageData.revenue.series.slice(-4).map((bucket) => (
              <div
                key={bucket.label}
                className="flex items-center justify-between rounded-lg border border-border/70 p-3 text-sm"
              >
                <span className="font-medium">{bucket.label}</span>
                <span className="text-muted-foreground">{bucket.revenueLabel}</span>
              </div>
            ))}
          </div>
        </DemoSectionCard>

        <DemoSectionCard
          title="Customers"
          icon={Users}
          description={`Total guests: ${pageData.customers.summary.totalGuests} / Repeat guests: ${pageData.customers.summary.repeatGuests}`}
        >
          <div className="space-y-3">
            {pageData.customers.customers.slice(0, 3).map((customer) => (
              <div
                key={customer.id}
                className="rounded-lg border border-border/70 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{customer.name}</span>
                  <span className="text-muted-foreground">
                    {customer.lifetimeValueLabel}
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {customer.preferredServiceName} / {customer.visitCount} visits
                </p>
              </div>
            ))}
          </div>
        </DemoSectionCard>

        <DemoSectionCard
          title="Setup snapshot"
          icon={Settings2}
          description="Mock readiness view for the demo business."
        >
          <div className="space-y-3">
            {pageData.settings.setupTasks.map((task) => (
              <div
                key={task.id}
                className="rounded-lg border border-border/70 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{task.label}</span>
                  <span
                    className={
                      task.status === "complete"
                        ? "text-primary"
                        : "text-muted-foreground"
                    }
                  >
                    {task.status}
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">{task.note}</p>
              </div>
            ))}
          </div>
        </DemoSectionCard>
      </section>
    </div>
  );
}
