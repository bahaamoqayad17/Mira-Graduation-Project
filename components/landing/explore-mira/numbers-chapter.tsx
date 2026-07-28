"use client";

import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  ExploreNumbersHighlightCard,
  ExploreNumbersMetricGrid,
  ExploreNumbersModeToggle,
} from "@/components/landing/explore-mira/chapter-panels";
import {
  fadeInUp,
  FOCUSED_IN_VIEW,
  type CostMetric,
  IntelligenceFeed,
  SectionShell,
  useLoopingStep,
} from "@/components/landing/explore-mira/shared";

export function NumbersChapter() {
  const t = useTranslations("ExploreMiraPublic.experience.numbers");
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, FOCUSED_IN_VIEW);
  const [mode, setMode] = useState<"provider" | "business">("provider");
  const providerSteps = t.raw("providerSteps") as CostMetric[];
  const businessSteps = t.raw("businessSteps") as CostMetric[];
  const providerCard = t.raw("providerCard") as CostMetric[];
  const businessCard = t.raw("businessCard") as CostMetric[];

  const activeSteps = mode === "provider" ? providerSteps : businessSteps;
  const activeCard = mode === "provider" ? providerCard : businessCard;
  const activeStep = useLoopingStep(activeSteps.length, 1180, 2400, isInView);

  return (
    <section ref={sectionRef}>
      <SectionShell
        label={t("label")}
        title={t("title")}
        description={t("description")}
      >
        <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
          <motion.div className="mx-auto w-full max-w-[380px] lg:max-w-none" {...fadeInUp}>
            <IntelligenceFeed
              title={t("feedTitle")}
              steps={activeSteps}
              activeStep={activeStep}
            />
          </motion.div>

          <motion.div className="mx-auto w-full max-w-[380px] lg:max-w-none" {...fadeInUp}>
            <div className="rounded-lg border border-border/70 bg-card/65 p-4 backdrop-blur sm:p-6">
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
                    {t("panelEyebrow")}
                  </p>
                  <h3 className="mt-2 max-w-[9ch] text-[2rem] font-semibold leading-[1.05] text-foreground sm:max-w-none sm:text-2xl">
                    {t("panelTitle")}
                  </h3>
                </div>
                <ExploreNumbersModeToggle
                  mode={mode}
                  options={[
                    { key: "provider", label: t("modes.provider") },
                    { key: "business", label: t("modes.business") },
                  ]}
                  onChange={setMode}
                />
              </div>

              <ExploreNumbersMetricGrid
                mode={mode}
                activeCard={activeCard}
                activeStep={activeStep}
              />

              <ExploreNumbersHighlightCard
                label={activeCard[activeCard.length - 1]?.label}
                value={activeCard[activeCard.length - 1]?.value}
              />
            </div>
          </motion.div>
        </div>
      </SectionShell>
    </section>
  );
}
