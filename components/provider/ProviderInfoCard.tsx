import type { LucideIcon } from "lucide-react";

export default function ProviderInfoCard({
  label,
  value,
  icon: Icon,
  valueClassName,
}: {
  label: string;
  value: string;
  icon?: LucideIcon;
  valueClassName?: string;
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-muted-foreground">
        {Icon ? <Icon className="h-4 w-4" /> : null}
        {label}
      </div>
      <p className={valueClassName ?? "mt-2 font-medium"}>{value}</p>
    </div>
  );
}
