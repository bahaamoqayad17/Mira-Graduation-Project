import type { ReactNode } from "react";
import DemoSessionHydrator from "@/components/demo/shared/DemoSessionHydrator";

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <DemoSessionHydrator />
      {children}
    </div>
  );
}
