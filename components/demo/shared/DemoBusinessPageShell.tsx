"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function DemoBusinessPageShell({
  badge = "Demo business",
  title,
  description,
  note = "This page uses local sample data and stays inside the demo session.",
  children,
}: {
  badge?: string;
  title: string;
  description: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Badge
          variant="outline"
          className="border-primary/25 bg-primary/5 text-primary"
        >
          {badge}
        </Badge>
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="max-w-3xl text-base leading-7 text-muted-foreground">
            {description}
          </p>
        </div>
      </div>

      <Card className="border-primary/15 bg-gradient-to-r from-primary/5 to-accent/5">
        <CardContent className="px-5 py-4 text-sm leading-6 text-muted-foreground">
          {note}
        </CardContent>
      </Card>

      {children}
    </div>
  );
}
