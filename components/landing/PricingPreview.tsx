"use client";

import { Button } from "@/components/ui/button";
import { Check, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import Logo from "@/components/Logo";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
  },
};

const PricingPreview = () => {
  const router = useRouter();
  const t = useTranslations("HomePage");
  const pricingBullets = [
    t("pricing.bullets.access"),
    t("pricing.bullets.scales"),
    t("pricing.bullets.square"),
  ];

  return (
    <section className="py-24 md:py-32 bg-background relative overflow-hidden">
      <div
        className="pointer-events-none absolute top-1/2 left-1/4 w-[420px] h-[420px] -translate-y-1/2 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, hsl(var(--cyan) / 0.15), transparent 67%)",
        }}
      />
      <div
        className="pointer-events-none absolute top-1/2 right-1/4 w-[420px] h-[420px] -translate-y-1/2 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 40% 40%, hsl(var(--purple) / 0.15), transparent 68%)",
        }}
      />

      <div className="container mx-auto px-6 relative">
        <motion.div
          className="text-center mb-16"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
        >
          <motion.div
            className="flex justify-center mb-6"
            animate={{ scale: [1, 1.02, 1], opacity: [1, 0.95, 1] }}
            transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
          >
            <Logo size={56} />
          </motion.div>

          <h2 className="text-headline text-foreground mb-4">
            {t("pricing.headingPrefix")}{" "}
            <span className="gradient-text">{t("pricing.headingHighlight")}</span>{" "}
            {t("pricing.headingSuffix")}
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            {t("pricing.description")}
          </p>
        </motion.div>

        <motion.div
          className="mx-auto grid max-w-3xl gap-4 md:grid-cols-[1fr_1fr]"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={fadeInUp}
        >
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 shadow-ambient md:col-span-2">
            <div className="absolute left-0 right-0 top-0 h-0.5 bg-gradient-to-r from-cyan via-purple to-magenta" />

            <div className="mb-6 text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan/20 bg-gradient-to-r from-cyan/10 to-purple/10 px-3 py-1 text-xs font-medium">
                <span className="gradient-text">
                  {t("common.privateRelease")}
                </span>
              </div>
              <h3 className="mb-2 text-xl font-medium text-foreground">
                {t("pricing.planName")}
              </h3>
              <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
                {t("pricing.planDescription")}
              </p>
            </div>

            <div className="mb-8 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-background/70 p-4 text-center">
                <p className="text-xs text-muted-foreground">
                  {t("pricing.baseLabel")}
                </p>
                <p className="mt-2 text-3xl font-medium gradient-text">
                  {t("pricing.baseValue")}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background/70 p-4 text-center">
                <p className="text-xs text-muted-foreground">
                  {t("pricing.usageLabel")}
                </p>
                <p className="mt-2 text-3xl font-medium gradient-text">
                  {t("pricing.usageValue")}
                </p>
              </div>
            </div>

            <ul className="mb-8 space-y-3">
              {pricingBullets.map((feature) => (
                <li key={feature} className="flex items-center gap-3">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan/20 to-purple/20">
                    <Check className="h-3 w-3 text-primary" />
                  </div>
                  <span className="text-sm text-foreground">{feature}</span>
                </li>
              ))}
            </ul>

            <Button
              size="lg"
              className="w-full btn-gradient group"
              onClick={() => router.push("/setup-mira")}
            >
              {t("common.requestAccess")}
              <ArrowRight className="ms-2 h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              {t("pricing.nextSteps")}
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default PricingPreview;
