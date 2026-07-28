"use client";

import { motion } from "framer-motion";
import { Boxes, CheckCircle2, Clock, Compass, Scissors, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type TimelineFeature = {
  title: string;
  description?: string;
  items?: string[];
  badge?: string;
};

const sections = [
  { key: "available", icon: CheckCircle2, tone: "text-success" },
  { key: "soon", icon: Clock, tone: "text-primary" },
  { key: "future", icon: Compass, tone: "text-accent" },
];

const fadeInUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as const },
};

export default function ExploreMiraClient() {
  const t = useTranslations("ExploreMira");

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={{
        animate: {
          transition: {
            staggerChildren: 0.08,
          },
        },
      }}
    >
      <motion.div
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        variants={fadeInUp}
      >
        <div>
          <Badge variant="outline" className="mb-3 bg-card">
            <Sparkles className="me-1.5 h-3.5 w-3.5 text-primary" />
            {t("badge")}
          </Badge>
          <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">{t("subtitle")}</p>
        </div>
      </motion.div>

      <motion.div className="grid gap-4 xl:grid-cols-3" variants={fadeInUp}>
        {sections.map((section) => {
          const Icon = section.icon;
          const features = t.raw(`${section.key}.features`) as TimelineFeature[];

          return (
            <Card key={section.key} className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className={`h-5 w-5 ${section.tone}`} />
                  {t(`${section.key}.title`)}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {features.map((feature) => (
                  <div
                    key={feature.title}
                    className="rounded-lg border border-border bg-secondary/25 p-4"
                  >
                    <div className="flex items-start gap-3">
                      {section.key === "available" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      ) : section.key === "soon" && feature.title.includes("LFBER") ? (
                        <Scissors className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      ) : (
                        <Boxes className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{feature.title}</p>
                          {feature.badge ? (
                            <Badge variant="outline" className="text-[10px] uppercase tracking-[0.14em]">
                              {feature.badge}
                            </Badge>
                          ) : null}
                        </div>
                        {feature.description && (
                          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                            {feature.description}
                          </p>
                        )}
                        {feature.items && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {feature.items.map((item) => (
                              <Badge key={item} variant="outline">
                                {item}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </motion.div>

      <motion.div variants={fadeInUp}>
        <Card className="border-primary/20 bg-primary/10">
          <CardContent className="p-5">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("footerNote")}
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
