"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const businessDemoLinks = [
  { href: "/demo/business", label: "Overview" },
  { href: "/demo/business/bookings", label: "Bookings" },
  { href: "/demo/business/conversations", label: "Conversations" },
  { href: "/demo/business/waitlist", label: "Waitlist" },
  { href: "/demo/business/revenue", label: "Revenue" },
  { href: "/demo/business/customers", label: "Customers" },
  { href: "/demo/business/settings", label: "Settings" },
];

export default function BusinessDemoShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <section className="container mx-auto px-6 py-10 md:py-14">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="rounded-2xl border border-border/60 bg-card/40 p-4">
          <div className="flex flex-wrap gap-2">
            {businessDemoLinks.map((link) => {
              const isActive = pathname === link.href;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                    isActive
                      ? "border-primary/30 bg-primary/10 text-primary"
                      : "border-border/60 text-muted-foreground hover:border-primary/20 hover:text-foreground",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>

        {children}
      </div>
    </section>
  );
}
