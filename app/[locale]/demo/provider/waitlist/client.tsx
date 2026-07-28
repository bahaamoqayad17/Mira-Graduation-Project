"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getProviderWaitlistDemo } from "@/lib/demo";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DemoEmptyState from "@/components/demo/shared/DemoEmptyState";

const sleep = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

export default function DemoProviderWaitlistClient({
  locale,
}: {
  locale: string;
}) {
  const { session, hydrated, updateSession } = useDemoStore();
  const [busyId, setBusyId] = useState<string | null>(null);

  const waitlist = useMemo(() => {
    if (!hydrated || !session) return null;
    return getProviderWaitlistDemo(locale, session.provider);
  }, [hydrated, locale, session]);

  const claimOpening = async (waitlistId: string) => {
    if (!waitlist) return;

    const target = waitlist.entries.find((entry) => entry.id === waitlistId);
    if (!target) return;

    setBusyId(waitlistId);
    await sleep(600);
    updateSession((current) => ({
      ...current,
      provider: {
        ...current.provider,
        waitlist: current.provider.waitlist.map((entry) =>
          entry.id === waitlistId ? { ...entry, status: "filled" } : entry,
        ),
      },
    }));
    setBusyId(null);
    toast.success(`Claimed the opening for ${target.customerName}.`);
  };

  if (!hydrated || !session || !waitlist) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-2xl border border-border/70 bg-card/40" />
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-28 rounded-2xl border border-border/70 bg-card/40"
            />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-52 rounded-2xl border border-border/70 bg-card/40"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <Badge variant="outline" className="border-primary/25 bg-primary/5 text-primary">
          Provider demo / Waitlist
        </Badge>
        <h2 className="text-3xl font-semibold tracking-tight">
          Provider waitlist surface
        </h2>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This mock waitlist supports claiming an opening so the provider-side flow
          feels like a working recovery tool.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Ready</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {waitlist.summary.ready}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Converted</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {waitlist.summary.converted}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Value</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {waitlist.summary.value}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {waitlist.summary.ready === 0 ? (
          <div className="md:col-span-2 xl:col-span-3">
            <DemoEmptyState
              title="No ready waitlist matches."
              description="The current provider demo has already worked through the available waitlist opportunities."
            />
          </div>
        ) : null}

        {waitlist.entries.map((entry) => (
          <Card key={entry.id}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold">{entry.customerName}</h3>
                <span className="text-sm font-medium text-primary">{entry.fitScore}% fit</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {entry.requestedServiceName} / {entry.preferredDateLabel}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {entry.preferredWindow}
              </p>
              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="rounded-full border border-border/60 px-3 py-1 text-muted-foreground">
                  {entry.statusLabel}
                </span>
                <span className="font-medium text-foreground">
                  {entry.opportunityLabel}
                </span>
              </div>
              {entry.status !== "filled" ? (
                <div className="mt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === entry.id}
                    onClick={() => claimOpening(entry.id)}
                  >
                    {busyId === entry.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    Claim opening
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
