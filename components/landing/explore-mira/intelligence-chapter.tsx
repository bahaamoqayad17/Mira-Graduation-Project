"use client";

import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  ExploreIntelligenceActionPaths,
  ExploreIntelligenceConfidenceCard,
  ExploreIntelligenceOpportunityCard,
  ExploreIntelligenceRecommendationCard,
} from "@/components/landing/explore-mira/chapter-panels";
import {
  fadeInUp,
  FOCUSED_IN_VIEW,
  type ActionPath,
  IntelligenceFeed,
  SectionShell,
  useLoopingStep,
} from "@/components/landing/explore-mira/shared";

export function IntelligenceChapter() {
  const t = useTranslations("ExploreMiraPublic.experience.intelligence");
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, FOCUSED_IN_VIEW);
  const intelligenceSteps = t.raw("steps") as Array<{ label: string; value: string }>;
  const activeStep = useLoopingStep(intelligenceSteps.length, 1120, 2800, isInView);
  const [expandedPath, setExpandedPath] = useState(0);
  const actionPaths = t.raw("actionPaths") as ActionPath[];

  return (
    <section ref={sectionRef}>
      <SectionShell
        label={t("label")}
        title={t("title")}
        description={t("description")}
      >
        <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
          <motion.div {...fadeInUp}>
            <IntelligenceFeed
              title={t("feedTitle")}
              steps={intelligenceSteps}
              activeStep={activeStep}
            />
          </motion.div>

          <motion.div {...fadeInUp}>
            <div className="rounded-lg border border-border/70 bg-card/65 p-6 backdrop-blur">
              <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
                {t("panelEyebrow")}
              </p>

              <ExploreIntelligenceOpportunityCard
                title={t("opportunity.title")}
                headline={t("opportunity.headline")}
                points={t.raw("opportunity.points") as string[]}
              />

              <ExploreIntelligenceRecommendationCard
                title={t("recommendation.title")}
                headline={t("recommendation.headline")}
                description={t("recommendation.description")}
              />

              <ExploreIntelligenceActionPaths
                title={t("actionPathsTitle")}
                actionPaths={actionPaths}
                expandedPath={expandedPath}
                onToggle={(index, open) => setExpandedPath(open ? -1 : index)}
                openLabel={t("actions.open")}
                hideLabel={t("actions.hide")}
                whatToDoLabel={t("actions.whatToDo")}
                suggestedMessageLabel={t("actions.suggestedMessage")}
              />

              <ExploreIntelligenceConfidenceCard
                title={t("confidence.title")}
                description={t("confidence.description")}
                score="56%"
                items={t.raw("confidence.items") as Array<{ label: string; value: string }>}
              />
            </div>
          </motion.div>
        </div>
      </SectionShell>
    </section>
  );
}
