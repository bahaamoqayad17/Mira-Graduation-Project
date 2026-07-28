import { ArrowRight, Building2, Scissors } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";

const entries = [
  {
    href: "/demo/business",
    title: "Business dashboard demo",
    description:
      "Owner-facing view with bookings, conversations, waitlist, customers, revenue, and setup progress.",
    icon: Building2,
  },
  {
    href: "/demo/provider",
    title: "Provider dashboard demo",
    description:
      "Provider-facing view with schedule, guests, earnings, services, and availability using the same mock world.",
    icon: Scissors,
  },
];

export default function DemoIndexPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-6 py-10">
      <div className="max-w-3xl space-y-3">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-primary">
          Interactive demo
        </p>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Choose a demo world
        </h2>
        <p className="text-base leading-7 text-muted-foreground">
          These routes reuse the dashboard experience with safe demo data, so we
          can show believable product flows without touching live business state.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {entries.map((entry) => {
          const Icon = entry.icon;

          return (
            <Link key={entry.href} href={entry.href} className="group block">
              <Card className="h-full border-border/70 transition-all duration-200 group-hover:border-primary/30 group-hover:shadow-[0_0_0_1px_rgba(94,234,212,0.12)]">
                <CardHeader className="space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="flex items-center justify-between gap-3 text-2xl">
                    <span>{entry.title}</span>
                    <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {entry.description}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
