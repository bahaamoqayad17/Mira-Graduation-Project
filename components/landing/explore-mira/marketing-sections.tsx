"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  BriefcaseBusiness,
  Crown,
  Sparkles,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { fadeInUp } from "@/components/landing/explore-mira/shared";

export function DemoDashboardsCTA() {
  const t = useTranslations("ExploreMiraPublic.experience.demoDashboards");

  return (
    <section className="px-6 py-16 md:py-20">
      <motion.div
        className="container mx-auto max-w-6xl rounded-lg border border-border/70 bg-card/65 p-6 backdrop-blur sm:p-8"
        {...fadeInUp}
      >
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-primary">
            {t("eyebrow")}
          </p>
          <h3 className="mt-3 text-3xl font-semibold text-foreground sm:text-4xl">
            {t("title")}
          </h3>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {t("description")}
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-border/70 bg-background/55 p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <BriefcaseBusiness className="h-5 w-5 text-primary" />
            </div>
            <h4 className="text-xl font-semibold text-foreground">
              {t("business.title")}
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {t("business.description")}
            </p>
            <Button asChild className="mt-5 btn-gradient h-11 px-6">
              <Link href="/demo/business">
                {t("business.action")}
                <ArrowRight className="ms-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="rounded-lg border border-border/70 bg-background/55 p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Crown className="h-5 w-5 text-primary" />
            </div>
            <h4 className="text-xl font-semibold text-foreground">
              {t("provider.title")}
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {t("provider.description")}
            </p>
            <Button asChild variant="outline" className="mt-5 h-11 px-6">
              <Link href="/demo/provider">
                {t("provider.action")}
                <ArrowRight className="ms-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm leading-relaxed text-muted-foreground">
          {t("note")}
        </p>
      </motion.div>
    </section>
  );
}

export function ExploreHero() {
  const t = useTranslations("ExploreMiraPublic.experience.hero");

  return (
    <section className="px-6 pb-14 pt-28 md:pb-20 md:pt-32">
      <motion.div className="container mx-auto max-w-5xl text-center" {...fadeInUp}>
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.24em] text-primary">
          {t("eyebrow")}
        </p>
        <h1 className="text-5xl font-semibold leading-tight text-foreground sm:text-6xl">
          {t("title")}
        </h1>
        <p className="mx-auto mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground">
          {t("description")}
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Button asChild className="btn-gradient hidden h-12 px-7 sm:inline-flex">
            <Link href="/setup-mira">
              {t("cta")}
              <ArrowRight className="ms-2 h-4 w-4" />
            </Link>
          </Button>
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-4 py-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            {t("tagline")}
          </div>
        </div>
      </motion.div>
    </section>
  );
}

export function ExploreEnding() {
  const t = useTranslations("ExploreMiraPublic.experience.ending");

  return (
    <section className="px-6 py-14">
      <motion.div
        className="container mx-auto max-w-4xl rounded-lg border border-primary/20 bg-primary/10 px-6 py-8 text-center"
        {...fadeInUp}
      >
        <p className="text-xs font-medium uppercase tracking-[0.24em] text-primary">
          {t("eyebrow")}
        </p>
        <h3 className="mt-3 text-3xl font-semibold text-foreground">
          {t("title")}
        </h3>
        <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {t("description")}
        </p>
      </motion.div>
    </section>
  );
}
