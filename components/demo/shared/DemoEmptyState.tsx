import type { ReactNode } from "react";

export default function DemoEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 p-5 text-sm">
      <div className="space-y-1">
        <p className="font-medium text-foreground">{title}</p>
        <p className="leading-6 text-muted-foreground">{description}</p>
      </div>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
