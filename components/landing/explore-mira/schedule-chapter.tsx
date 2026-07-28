"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  ExploreScheduleMetrics,
  ExploreScheduleSlotList,
  type ScheduleSlotState,
} from "@/components/landing/explore-mira/schedule-chapter-panels";
import {
  fadeInUp,
  FOCUSED_IN_VIEW,
  IntelligenceFeed,
  type OperatingStep,
  SectionShell,
  useLoopingStep,
} from "@/components/landing/explore-mira/shared";

export function ScheduleChapter() {
  const t = useTranslations("ExploreMiraPublic.experience.schedule");
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, FOCUSED_IN_VIEW);
  const steps = t.raw("steps") as OperatingStep[];
  const activeStep = useLoopingStep(steps.length, 1250, 2500, isInView);

  const slotFilled = activeStep >= 6;
  const slotPending = activeStep >= 3 && activeStep < 6;
  const baseSlots = t.raw("slots") as Array<{
    time: string;
    guest: string;
    service: string;
    state: "confirmed" | "break" | "open";
  }>;
  const dynamicSlot: {
    time: string;
    guest: string;
    service: string;
    state: ScheduleSlotState;
  } = {
    time: t("dynamicSlot.time"),
    guest: slotFilled ? t("dynamicSlot.filledGuest") : t("dynamicSlot.openGuest"),
    service: slotFilled
      ? t("dynamicSlot.filledService")
      : slotPending
        ? t("dynamicSlot.pendingService")
        : t("dynamicSlot.openService"),
    state: slotFilled ? "confirmed" : slotPending ? "pending" : "open",
  };
  const slots = [...baseSlots.slice(0, 3), dynamicSlot, ...baseSlots.slice(3)];

  return (
    <section ref={sectionRef}>
      <SectionShell
        label={t("label")}
        title={t("title")}
        description={t("description")}
      >
        <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
          <motion.div className="mx-auto w-full max-w-[380px] lg:max-w-none" {...fadeInUp}>
            <IntelligenceFeed
              title={t("feedTitle")}
              steps={steps}
              activeStep={activeStep}
            />
          </motion.div>

          <motion.div className="mx-auto w-full max-w-[380px] lg:max-w-none" {...fadeInUp}>
            <div className="rounded-lg border border-border/70 bg-card/65 p-4 backdrop-blur sm:p-6">
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
                    {t("panelEyebrow")}
                  </p>
                  <h3 className="mt-2 max-w-[12ch] text-[2rem] font-semibold leading-[1.05] text-foreground sm:max-w-none sm:text-2xl">
                    {t("panelTitle")}
                  </h3>
                </div>
                <ExploreScheduleMetrics
                  occupancyLabel={t("metrics.occupancy")}
                  occupancyValue={slotFilled ? "91%" : slotPending ? "84%" : "78%"}
                  revenueLabel={t("metrics.revenue")}
                  revenueValue={slotFilled ? "$845" : slotPending ? "$770" : "$695"}
                />
              </div>

              <ExploreScheduleSlotList
                slots={slots}
                bookedLabel={t("status.booked")}
                holdingLabel={t("status.holding")}
                blockedLabel={t("status.blocked")}
                openLabel={t("status.open")}
              />
            </div>
          </motion.div>
        </div>
      </SectionShell>
    </section>
  );
}
