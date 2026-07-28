"use client";

import { useEffect } from "react";
import { ensureDemoSession } from "@/lib/demo/store/use-demo-store";

export default function DemoSessionHydrator() {
  useEffect(() => {
    ensureDemoSession();
  }, []);

  return null;
}
