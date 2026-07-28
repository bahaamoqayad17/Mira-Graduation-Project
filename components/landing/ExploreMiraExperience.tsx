"use client";

import { useTranslations } from "next-intl";
import {
  DashboardLayerBand,
  IntelligenceChapter,
  MemoryChapter,
  NumbersChapter,
  ScheduleChapter,
} from "@/components/landing/explore-mira/chapters";
import {
  DemoDashboardsCTA,
  ExploreEnding,
  ExploreHero,
} from "@/components/landing/explore-mira/marketing-sections";
import { TypewriterBridge } from "@/components/landing/explore-mira/shared";

export default function ExploreMiraExperience() {
  const t = useTranslations("ExploreMiraPublic.experience");

  return (
    <>
      <ExploreHero />
      <MemoryChapter />
      <TypewriterBridge lines={t.raw("bridges.memoryToSchedule") as string[]} />
      <ScheduleChapter />
      <DashboardLayerBand />
      <TypewriterBridge lines={t.raw("bridges.scheduleToNumbers") as string[]} />
      <NumbersChapter />
      <TypewriterBridge lines={t.raw("bridges.numbersToIntelligence") as string[]} />
      <IntelligenceChapter />
      <DemoDashboardsCTA />
      <ExploreEnding />
    </>
  );
}
