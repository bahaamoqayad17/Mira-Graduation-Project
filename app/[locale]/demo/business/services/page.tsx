"use client";

import { Clock3, DollarSign, Scissors, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DemoBusinessPageShell from "@/components/demo/shared/DemoBusinessPageShell";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoBusinessBookings, getDemoBusinessServices } from "@/lib/demo/live-adapters";

export default function DemoBusinessServicesPage() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-96 rounded-3xl border border-border/70 bg-card/40" />;
  }

  const services = getDemoBusinessServices(session.business);
  const bookings = getDemoBusinessBookings(session.business);

  return (
    <DemoBusinessPageShell
      title="Services"
      description="A demo catalog of the services MIRA can book, with sample pricing, duration, and demand signals."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Enabled services</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {services.filter((service) => service.isActive).length}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Average price</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            $
            {Math.round(
              services.reduce((sum, service) => sum + service.price, 0) /
                Math.max(services.length, 1),
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Average duration</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {Math.round(
              services.reduce((sum, service) => sum + service.durationMins, 0) /
                Math.max(services.length, 1),
            )}
            m
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Booked this demo week</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{bookings.length}</CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {services.map((service) => {
          const serviceBookings = bookings.filter((booking) => booking.service?._id === service._id);
          return (
            <Card key={service._id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl">{service.name}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {service.description || "Demo service mapped from the business seed data."}
                    </p>
                  </div>
                  <Badge variant="outline" className="border-primary/20 bg-primary/10 text-primary">
                    {service.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border/70 p-3">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock3 className="h-4 w-4" />
                      Duration
                    </div>
                    <p className="mt-2 text-lg font-semibold">{service.durationMins} min</p>
                  </div>
                  <div className="rounded-xl border border-border/70 p-3">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <DollarSign className="h-4 w-4" />
                      Price
                    </div>
                    <p className="mt-2 text-lg font-semibold">
                      ${service.price.toLocaleString("en-US")}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 p-3">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Scissors className="h-4 w-4" />
                      Demand
                    </div>
                    <p className="mt-2 text-lg font-semibold">{serviceBookings.length}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">
                    <Sparkles className="me-1 h-3.5 w-3.5 text-primary" />
                    {serviceBookings.length >= 2 ? "Steady demand" : "Opportunity to grow"}
                  </Badge>
                  <Badge variant="outline">
                    {service.price >= 75 ? "Premium ticket" : "Core menu"}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </DemoBusinessPageShell>
  );
}
