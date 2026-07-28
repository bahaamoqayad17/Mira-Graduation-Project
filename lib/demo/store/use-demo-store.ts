"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { demoBusinessWorld } from "@/lib/demo/business/seed";
import { demoProviderWorld } from "@/lib/demo/provider/seed";
import type {
  DemoBusinessWorld,
  DemoProviderWorld,
} from "@/lib/demo/shared/types";

const DEMO_SESSION_STORAGE_KEY = "mira-demo-session-v1";

export type DemoSessionState = {
  business: DemoBusinessWorld;
  provider: DemoProviderWorld;
};

const cloneDemoState = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const createInitialDemoSession = (): DemoSessionState => ({
  business: cloneDemoState(demoBusinessWorld),
  provider: cloneDemoState(demoProviderWorld),
});

export const readDemoSession = (): DemoSessionState | null => {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoSessionState;
  } catch {
    return null;
  }
};

export const writeDemoSession = (session: DemoSessionState) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(session));
};

export const ensureDemoSession = () => {
  const existing = readDemoSession();
  if (existing) return existing;

  const initial = createInitialDemoSession();
  writeDemoSession(initial);
  return initial;
};

export const resetDemoSession = () => {
  const initial = createInitialDemoSession();
  writeDemoSession(initial);
  return initial;
};

export function useDemoStore() {
  const [session, setSession] = useState<DemoSessionState | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const next = ensureDemoSession();
    setSession(next);
    setHydrated(true);
  }, []);

  const updateSession = useCallback(
    (updater: (current: DemoSessionState) => DemoSessionState) => {
      setSession((current) => {
        const base = current ?? createInitialDemoSession();
        const next = updater(base);
        writeDemoSession(next);
        return next;
      });
    },
    [],
  );

  const resetSession = useCallback(() => {
    const next = resetDemoSession();
    setSession(next);
    setHydrated(true);
    return next;
  }, []);

  return useMemo(
    () => ({
      session,
      hydrated,
      updateSession,
      resetSession,
    }),
    [hydrated, resetSession, session, updateSession],
  );
}
