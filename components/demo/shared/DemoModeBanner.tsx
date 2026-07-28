"use client";

import { FlaskConical, Sparkles } from "lucide-react";

export default function DemoModeBanner({
  title = "Demo mode",
  description,
}: {
  title?: string;
  description: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-gradient-to-r from-primary/10 via-accent/10 to-transparent px-4 py-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-background/80 text-primary">
        <FlaskConical className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          <Sparkles className="h-3.5 w-3.5 text-accent" />
        </div>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}
