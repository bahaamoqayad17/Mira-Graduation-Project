import { Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProviderOverviewPageData } from "@/types/provider";

export default function ProviderOverviewBriefing({
  overview,
}: {
  overview: ProviderOverviewPageData["overview"];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Provider briefing</CardTitle>
        <CardDescription>
          This is still frontend-composed for now, using the operational
          overview response.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
          <div className="flex items-center gap-2 text-primary">
            <Sparkles className="h-4 w-4" />
            <p className="font-medium">What stands out right now</p>
          </div>
          <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
            <p>
              {overview.stats.appointmentsToday > 0
                ? `${overview.stats.appointmentsToday} appointments are already shaping today's chair time.`
                : "No appointments are on the board yet for today."}
            </p>
            <p>
              {overview.stats.openSlotsToday > 0
                ? `${overview.stats.openSlotsToday} open slot${overview.stats.openSlotsToday === 1 ? "" : "s"} can still be recovered.`
                : "No open slots are currently exposed in the provider calendar."}
            </p>
            <p>
              {overview.stats.providerWaitlistCount +
                overview.stats.unassignedEligibleWaitlistCount >
              0
                ? "There are waitlist opportunities connected to this provider context."
                : "No waitlist pressure is visible in the current provider context."}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
          <p className="font-medium">Operational details</p>
          <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
            <p>
              Business hours: {overview.todayCalendar.businessHours.open} -{" "}
              {overview.todayCalendar.businessHours.close}
            </p>
            <p>
              Provider hours:{" "}
              {overview.todayCalendar.providerAvailability.startTime} -{" "}
              {overview.todayCalendar.providerAvailability.endTime}
            </p>
            <p>
              Guest count tied to this provider: {overview.stats.guestCount}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
