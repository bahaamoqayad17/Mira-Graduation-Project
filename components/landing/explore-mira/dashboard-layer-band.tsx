"use client";

import { motion } from "framer-motion";
import { BriefcaseBusiness, Crown, Shield } from "lucide-react";
import { useTranslations } from "next-intl";
import { fadeInUp } from "@/components/landing/explore-mira/shared";

export function DashboardLayerBand() {
  const t = useTranslations("ExploreMiraPublic.experience.dashboardLayer");
  const translatedItems = t.raw("items") as Array<{
    title: string;
    description: string;
  }>;
  const items = [
    {
      icon: Shield,
      ...translatedItems[0],
    },
    {
      icon: BriefcaseBusiness,
      ...translatedItems[1],
    },
    {
      icon: Crown,
      ...translatedItems[2],
    },
  ];

  return (
    <section className="px-6 py-12">
      <motion.div className="container mx-auto max-w-6xl" {...fadeInUp}>
        <div className="mb-8 max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-primary">
            {t("label")}
          </p>
          <h3 className="mt-3 text-3xl font-semibold text-foreground">
            {t("title")}
          </h3>
          <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
            {t("description")}
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-border/70 bg-card/65 p-6 backdrop-blur"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <item.icon className="h-5 w-5 text-primary" />
              </div>
              <h4 className="text-lg font-semibold text-foreground">{item.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
