import type { ReactNode } from "react";

export default function ProviderGuidanceList({
  items,
  action,
}: {
  items: string[];
  action?: ReactNode;
}) {
  return (
    <div className="space-y-3 text-sm text-muted-foreground">
      {items.map((item) => (
        <div
          key={item}
          className="rounded-lg border border-border/70 bg-background/70 px-4 py-3"
        >
          {item}
        </div>
      ))}
      {action ? action : null}
    </div>
  );
}
