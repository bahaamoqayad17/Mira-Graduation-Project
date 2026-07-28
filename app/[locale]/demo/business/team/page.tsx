"use client";

import { Users, CalendarDays, DollarSign, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DemoBusinessPageShell from "@/components/demo/shared/DemoBusinessPageShell";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoBusinessTeamMembers, getDemoBusinessServices } from "@/lib/demo/live-adapters";

export default function DemoBusinessTeamPage() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-96 rounded-3xl border border-border/70 bg-card/40" />;
  }

  const team = getDemoBusinessTeamMembers(session.business);
  const services = getDemoBusinessServices(session.business);

  return (
    <DemoBusinessPageShell
      title="Team"
      description="A demo view of your active team, booking load, and provider coverage across the business."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Active team members</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{team.length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Bookable providers</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {team.filter((member) => member.isBookableProvider).length}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Assigned services</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{services.length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Revenue coverage</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            $
            {team
              .reduce((sum, member) => sum + (member.totalRevenue ?? 0), 0)
              .toLocaleString("en-US")}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {team.map((member) => (
          <Card key={member._id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-xl">{member.user?.name ?? "Provider"}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">{member.providerDisplayName}</p>
                </div>
                <Badge variant="outline" className="border-primary/20 bg-primary/10 text-primary">
                  {member.role}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border/70 p-3">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="h-4 w-4" />
                    Bookings
                  </div>
                  <p className="mt-2 text-lg font-semibold">{member.totalBookings ?? 0}</p>
                </div>
                <div className="rounded-xl border border-border/70 p-3">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <DollarSign className="h-4 w-4" />
                    Revenue
                  </div>
                  <p className="mt-2 text-lg font-semibold">
                    ${(member.totalRevenue ?? 0).toLocaleString("en-US")}
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 p-3">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="h-4 w-4" />
                    Priority
                  </div>
                  <p className="mt-2 text-lg font-semibold">{member.bookingPriority ?? 0}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-foreground">Service coverage</p>
                <div className="flex flex-wrap gap-2">
                  {services.slice(0, 4).map((service) => (
                    <Badge key={`${member._id}-${service._id}`} variant="outline">
                      <Sparkles className="me-1 h-3.5 w-3.5 text-primary" />
                      {service.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </DemoBusinessPageShell>
  );
}
