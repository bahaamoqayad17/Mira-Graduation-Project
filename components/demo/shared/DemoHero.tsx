import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";

export default function DemoHero({
  badge,
  title,
  description,
  aside,
}: {
  badge: string;
  title: string;
  description: string;
  aside?: ReactNode;
}) {
  return (
    <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
      <div className="space-y-3">
        <Badge
          variant="outline"
          className="border-primary/25 bg-primary/5 text-primary"
        >
          {badge}
        </Badge>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h2>
        <p className="max-w-4xl text-base leading-7 text-muted-foreground">
          {description}
        </p>
      </div>

      {aside ? <div>{aside}</div> : null}
    </section>
  );
}
