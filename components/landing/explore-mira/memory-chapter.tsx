"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  ClientPhone,
  fadeInUp,
  FOCUSED_IN_VIEW,
  IntelligenceFeed,
  type MemoryStep,
  SectionShell,
  useLoopingStep,
} from "@/components/landing/explore-mira/shared";

export function MemoryChapter() {
  const t = useTranslations("ExploreMiraPublic.experience.memory");
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, FOCUSED_IN_VIEW);
  const steps = t.raw("steps") as MemoryStep[];
  const activeStep = useLoopingStep(steps.length, 1400, 2600, isInView);

  return (
    <section ref={sectionRef}>
      <SectionShell
        label={t("label")}
        title={t("title")}
        description={t("description")}
      >
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <motion.div className="mx-auto w-full max-w-[380px] lg:max-w-none" {...fadeInUp}>
            <IntelligenceFeed
              title={t("feedTitle")}
              steps={steps}
              activeStep={activeStep}
            />
          </motion.div>
          <motion.div className="flex justify-center lg:justify-center" {...fadeInUp}>
            <ClientPhone
              title={t("phone.title")}
              subtitle={t("phone.subtitle")}
              inputPlaceholder={t("phone.inputPlaceholder")}
              customerMessage={t("phone.customerMessage")}
              aiMessage={t("phone.aiMessage")}
              revealReply={activeStep >= steps.length - 1}
            />
          </motion.div>
        </div>
      </SectionShell>
    </section>
  );
}
