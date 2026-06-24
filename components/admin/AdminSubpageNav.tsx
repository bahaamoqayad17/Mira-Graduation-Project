"use client";

import { Link, usePathname } from "@/i18n/navigation";

export type AdminSubpageNavItem = {
  label: string;
  href: string;
};

export const settingsSubpageItems: AdminSubpageNavItem[] = [
  { label: "Feature Flags", href: "/admin/settings/feature-flags" },
  { label: "Plans", href: "/admin/settings/plans" },
  { label: "AI", href: "/admin/settings/ai" },
  { label: "Templates", href: "/admin/settings/templates" },
  { label: "Integrations", href: "/admin/settings/integrations" },
  { label: "Admin Users", href: "/admin/settings/admin-users" },
];

export const systemSubpageItems: AdminSubpageNavItem[] = [
  { label: "Jobs", href: "/admin/system/jobs" },
  { label: "Webhooks", href: "/admin/system/webhooks" },
];

export default function AdminSubpageNav({
  items,
}: {
  items: AdminSubpageNavItem[];
}) {
  const pathname = usePathname();

  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-md px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
