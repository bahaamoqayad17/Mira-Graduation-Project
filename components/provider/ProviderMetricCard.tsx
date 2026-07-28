import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type ProviderMetricTone =
  | "blue"
  | "green"
  | "amber"
  | "violet"
  | "rose"
  | "cyan";

const toneClasses: Record<
  ProviderMetricTone,
  {
    iconWrap: string;
    icon: string;
    pill: string;
  }
> = {
  blue: {
    iconWrap: "bg-blue-500/18 ring-1 ring-blue-400/20",
    icon: "text-blue-400",
    pill: "bg-blue-500/12 text-blue-400",
  },
  green: {
    iconWrap: "bg-emerald-500/18 ring-1 ring-emerald-400/20",
    icon: "text-emerald-400",
    pill: "bg-emerald-500/12 text-emerald-400",
  },
  amber: {
    iconWrap: "bg-amber-500/18 ring-1 ring-amber-400/20",
    icon: "text-amber-400",
    pill: "bg-amber-500/12 text-amber-400",
  },
  violet: {
    iconWrap: "bg-violet-500/18 ring-1 ring-violet-400/20",
    icon: "text-violet-400",
    pill: "bg-violet-500/12 text-violet-400",
  },
  rose: {
    iconWrap: "bg-rose-500/18 ring-1 ring-rose-400/20",
    icon: "text-rose-400",
    pill: "bg-rose-500/12 text-rose-400",
  },
  cyan: {
    iconWrap: "bg-cyan-500/18 ring-1 ring-cyan-400/20",
    icon: "text-cyan-400",
    pill: "bg-cyan-500/12 text-cyan-400",
  },
};

type ProviderMetricCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  note?: string;
  badgeText?: string;
  tone?: ProviderMetricTone;
  valueClassName?: string;
  className?: string;
};

export default function ProviderMetricCard({
  icon: Icon,
  label,
  value,
  note,
  badgeText,
  tone = "blue",
  valueClassName,
  className,
}: ProviderMetricCardProps) {
  const toneClass = toneClasses[tone];

  return (
    <Card
      className={cn(
        "border-border/70 bg-card/90 shadow-sm transition-colors hover:border-primary/20",
        className,
      )}
    >
      <CardContent className="p-5">
        <div
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-full",
            toneClass.iconWrap,
          )}
        >
          <Icon className={cn("h-5 w-5", toneClass.icon)} />
        </div>

        <p className="mt-4 text-sm font-medium text-muted-foreground">{label}</p>

        <p
          className={cn(
            "mt-3 break-words text-3xl font-semibold leading-none tracking-tight text-foreground",
            valueClassName,
          )}
        >
          {value}
        </p>

        {badgeText ? (
          <div
            className={cn(
              "mt-4 inline-flex w-fit rounded-lg px-3 py-1.5 text-xs font-medium",
              toneClass.pill,
            )}
          >
            {badgeText}
          </div>
        ) : null}

        {note ? (
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{note}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
