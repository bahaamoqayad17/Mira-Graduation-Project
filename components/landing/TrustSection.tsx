"use client";

import { Shield, Lock, Eye, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import Logo from "@/components/Logo";
import { useTranslations } from "next-intl";

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
  },
};

const TrustSection = () => {
  const t = useTranslations("HomePage");
  const trustPoints = [
    t("trust.points.payments"),
    t("trust.points.encryption"),
    t("trust.points.access"),
    t("trust.points.logs"),
    t("trust.points.operations"),
  ];

  const bulletIcons = [Shield, Lock, Eye, CheckCircle2, CheckCircle2] as const;

  return (
    <section className="py-24 md:py-32 bg-card/50 border-y border-border/50 relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-32 left-0 w-[420px] h-[420px] blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, hsl(var(--cyan) / 0.18), transparent 65%)",
        }}
      />
      <div
        className="pointer-events-none absolute -bottom-40 right-0 w-[460px] h-[460px] blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 45% 45%, hsl(var(--purple) / 0.16), transparent 68%)",
        }}
      />

      <div className="container mx-auto px-6 relative">
        <motion.div
          className="text-center mb-12"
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
            <Logo size={48} />
          </motion.div>

          <h2 className="text-headline text-foreground mb-4">
            {t("trust.headingPrefix")}{" "}
            <span className="gradient-text">{t("trust.headingHighlight")}</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            {t("trust.description")}
          </p>
        </motion.div>

        <motion.div
          className="max-w-xl mx-auto rounded-2xl border border-border/60 bg-background/70 backdrop-blur-sm p-8"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={fadeInUp}
        >
          <ul className="space-y-4">
            {trustPoints.map((point, index) => {
              const Icon = bulletIcons[index] ?? CheckCircle2;
              return (
                <li key={point} className="flex items-start gap-3">
                  <div className="mt-0.5 w-5 h-5 rounded-full bg-gradient-to-br from-cyan/20 to-purple/20 flex items-center justify-center flex-shrink-0">
                    <Icon
                      className="w-3.5 h-3.5 text-primary"
                      strokeWidth={1.8}
                    />
                  </div>
                  <span className="text-sm text-foreground leading-relaxed">
                    {point}
                  </span>
                </li>
              );
            })}
          </ul>

          <p className="text-xs text-muted-foreground mt-6">
            {t("trust.support")}
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default TrustSection;
