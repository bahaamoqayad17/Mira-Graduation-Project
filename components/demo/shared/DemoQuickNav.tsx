import { Link } from "@/i18n/navigation";

type DemoQuickNavItem = {
  label: string;
  href?: string;
  active?: boolean;
  comingSoon?: boolean;
};

export default function DemoQuickNav({
  title,
  items,
}: {
  title: string;
  items: DemoQuickNavItem[];
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
        {title}
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const className = item.active
            ? "border-primary/30 bg-primary/10 text-primary"
            : "border-border/70 bg-card text-muted-foreground";

          if (item.href && !item.comingSoon) {
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition-colors hover:border-primary/25 hover:text-foreground ${className}`}
              >
                <span>{item.label}</span>
              </Link>
            );
          }

          return (
            <span
              key={item.label}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm ${className}`}
            >
              <span>{item.label}</span>
              {item.comingSoon ? (
                <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  Soon
                </span>
              ) : null}
            </span>
          );
        })}
      </div>
    </div>
  );
}
