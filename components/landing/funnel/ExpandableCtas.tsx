"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { PUBLIC_ROUTES } from "@/lib/routing/routes";
import type { CtaKey } from "./types";

export default function ExpandableCtas({
  onTextMiraClick,
}: {
  onTextMiraClick: () => void;
}) {
  const t = useTranslations("FunnelLanding");
  const router = useRouter();
  const [activeCta, setActiveCta] = useState<CtaKey>("text");
  const [pausedCta, setPausedCta] = useState<CtaKey | null>(null);

  const ctas = useMemo(() => {
    try {
      return t.raw("cta.items") as Array<{
        key: CtaKey;
        label: string;
        description: string;
      }>;
    } catch {
      return [];
    }
  }, [t]);

  useEffect(() => {
    if (pausedCta || ctas.length <= 1) return;

    const interval = window.setInterval(() => {
      setActiveCta((current) => {
        const index = Math.max(
          0,
          ctas.findIndex((cta) => cta.key === current),
        );
        const next = ctas[(index + 1) % ctas.length];
        return next?.key ?? current;
      });
    }, 4200);

    return () => {
      window.clearInterval(interval);
    };
  }, [activeCta, ctas, pausedCta]);

  const handleClick = (key: CtaKey) => {
    if (key === "text") {
      onTextMiraClick();
      return;
    }

    if (key === "setup") {
      router.push(PUBLIC_ROUTES.setupMira);
      return;
    }

    if (key === "explore") {
      router.push(PUBLIC_ROUTES.exploreMira);
      return;
    }

    document.getElementById("phone-demo")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      {ctas.map((cta) => {
        const isActive = activeCta === cta.key;
        return (
          <button
            key={cta.key}
            onMouseEnter={() => {
              setPausedCta(cta.key);
              setActiveCta(cta.key);
            }}
            onMouseLeave={() => setPausedCta(null)}
            onFocus={() => {
              setPausedCta(cta.key);
              setActiveCta(cta.key);
            }}
            onBlur={() => setPausedCta(null)}
            onClick={() => handleClick(cta.key)}
            className={`group relative min-h-[92px] overflow-hidden rounded-md border px-4 py-3.5 text-start transition-all duration-500 ease-out ${
              isActive
                ? "border-primary/40 bg-primary text-primary-foreground shadow-lg shadow-primary/15 sm:flex-[1.3]"
                : "border-border bg-card/70 text-foreground hover:border-primary/35 sm:flex-1"
            }`}
          >
            <div className="relative h-full min-h-[64px]">
              <div
                className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-300 ${
                  isActive ? "-translate-y-3 opacity-0" : "translate-y-0 opacity-100"
                }`}
              >
                <div className="flex items-center justify-center gap-3 text-center">
                  <span className="text-[1.12rem] font-semibold leading-none">
                    {cta.label}
                  </span>
                  <ArrowRight className="h-4.5 w-4.5 shrink-0" />
                </div>
              </div>

              <div
                className={`absolute inset-0 flex flex-col justify-between transition-all duration-300 ${
                  isActive ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="min-w-0 flex-1 pt-0.5 text-sm font-medium leading-tight">
                    {cta.label}
                  </span>
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" />
                </div>
                <span
                  className={`mt-2 block line-clamp-2 pe-8 text-xs leading-relaxed transition-opacity duration-300 ${
                    isActive ? "opacity-90" : "opacity-0"
                  }`}
                >
                  {cta.description}
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
