"use client";

import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";

export default function DemoResetButton() {
  const { resetSession, hydrated } = useDemoStore();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={!hydrated}
      className="border-border/70"
      onClick={() => {
        resetSession();
        toast.success("Demo state reset.");
      }}
    >
      <RotateCcw className="me-2 h-4 w-4" />
      Reset demo
    </Button>
  );
}
