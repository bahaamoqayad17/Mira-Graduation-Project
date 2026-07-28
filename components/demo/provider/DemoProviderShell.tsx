"use client";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import Logo from "@/components/Logo";

type DemoProviderShellProps = {
  current:
    | "overview"
    | "schedule"
    | "waitlist"
    | "guests"
    | "earnings";
  businessName: string;
  roleLabel: string;
  providerName: string;
  children: React.ReactNode;
};

const navItems = [
  { key: "overview", href: "/demo/provider", label: "Overview" },
  { key: "schedule", href: "/demo/provider/schedule", label: "Schedule" },
  { key: "waitlist", href: "/demo/provider/waitlist", label: "Waitlist" },
  { key: "guests", href: "/demo/provider/guests", label: "Guests" },
  { key: "earnings", href: "/demo/provider/earnings", label: "Earnings" },
] as const;

export default function DemoProviderShell({
  current,
  businessName,
  roleLabel,
  providerName,
  children,
}: DemoProviderShellProps) {
  return (
    <section className="relative overflow-hidden px-6 py-14 md:py-18">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(92,227,239,0.14),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(149,118,255,0.12),transparent_26%)]" />
      <div className="container relative mx-auto max-w-7xl">
        <div className="rounded-[28px] border border-border/60 bg-card/70 p-6 shadow-[0_0_60px_rgba(92,227,239,0.04)] backdrop-blur-sm md:p-8">
          <div className="flex flex-col gap-6 border-b border-border/60 pb-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-4">
                <Logo size={44} />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="border-primary/25 bg-primary/10 text-primary hover:bg-primary/10">
                      Interactive Demo
                    </Badge>
                    <Badge
                      variant="outline"
                      className="border-border/70 bg-background/40"
                    >
                      Sample provider workspace
                    </Badge>
                  </div>
                  <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground md:text-4xl">
                    MIRA Provider Demo
                  </h1>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
                    Explore the provider-side workflow with connected mock data:
                    schedule, guests, waitlist opportunities, and earnings in a
                    safe public demo.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 bg-background/50 px-4 py-3 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">{providerName}</p>
                <p>{roleLabel}</p>
                <p className="mt-1">{businessName}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className={cn(
                    "inline-flex h-10 items-center justify-center rounded-full border px-4 text-sm font-medium transition-colors",
                    current === item.key
                      ? "border-primary/30 bg-primary/12 text-primary"
                      : "border-border/60 bg-background/40 text-muted-foreground hover:border-primary/20 hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-6">{children}</div>
        </div>
      </div>
    </section>
  );
}
