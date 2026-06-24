"use client";

import { motion } from "framer-motion";
import Logo from "@/components/Logo";
import { useTranslations } from "next-intl";

// Custom vector illustrations with gradient styling
const FeatureIllustration = ({ type }: { type: string }) => {
  const gradientId = `gradient-${type}`;

  const illustrations: Record<string, React.ReactNode> = {
    sms: (
      <svg viewBox="0 0 80 80" className="w-full h-full">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--cyan))" />
            <stop offset="100%" stopColor="hsl(var(--purple))" />
          </linearGradient>
        </defs>
        <rect
          x="20"
          y="10"
          width="40"
          height="60"
          rx="6"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <rect
          x="24"
          y="18"
          width="32"
          height="44"
          rx="2"
          fill={`url(#${gradientId})`}
          fillOpacity="0.1"
        />
        <rect
          x="28"
          y="24"
          width="20"
          height="8"
          rx="4"
          fill={`url(#${gradientId})`}
          fillOpacity="0.4"
        />
        <rect
          x="32"
          y="36"
          width="16"
          height="8"
          rx="4"
          fill={`url(#${gradientId})`}
          fillOpacity="0.6"
        />
        <rect
          x="28"
          y="48"
          width="22"
          height="8"
          rx="4"
          fill={`url(#${gradientId})`}
          fillOpacity="0.8"
        />
        <rect
          x="35"
          y="64"
          width="10"
          height="2"
          rx="1"
          fill={`url(#${gradientId})`}
        />
      </svg>
    ),
    brain: (
      <svg viewBox="0 0 80 80" className="w-full h-full">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--cyan))" />
            <stop offset="50%" stopColor="hsl(var(--purple))" />
            <stop offset="100%" stopColor="hsl(var(--magenta))" />
          </linearGradient>
        </defs>
        <path
          d="M40 15c-12 0-22 10-22 22 0 8 4 15 10 19v9c0 2 2 4 4 4h16c2 0 4-2 4-4v-9c6-4 10-11 10-19 0-12-10-22-22-22z"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <circle cx="32" cy="32" r="3" fill={`url(#${gradientId})`} />
        <circle cx="48" cy="32" r="3" fill={`url(#${gradientId})`} />
        <circle cx="40" cy="26" r="3" fill={`url(#${gradientId})`} />
        <circle cx="36" cy="42" r="3" fill={`url(#${gradientId})`} />
        <circle cx="44" cy="42" r="3" fill={`url(#${gradientId})`} />
        <line
          x1="32"
          y1="32"
          x2="40"
          y2="26"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />
        <line
          x1="48"
          y1="32"
          x2="40"
          y2="26"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />
        <line
          x1="32"
          y1="32"
          x2="36"
          y2="42"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />
        <line
          x1="48"
          y1="32"
          x2="44"
          y2="42"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />
        <line
          x1="36"
          y1="42"
          x2="44"
          y2="42"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />
        <circle
          cx="26"
          cy="24"
          r="2"
          fill={`url(#${gradientId})`}
          fillOpacity="0.5"
        />
        <circle
          cx="54"
          cy="24"
          r="2"
          fill={`url(#${gradientId})`}
          fillOpacity="0.5"
        />
      </svg>
    ),
    payment: (
      <svg viewBox="0 0 80 80" className="w-full h-full">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--cyan))" />
            <stop offset="100%" stopColor="hsl(var(--purple))" />
          </linearGradient>
        </defs>
        <rect
          x="12"
          y="22"
          width="56"
          height="36"
          rx="4"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <rect
          x="12"
          y="32"
          width="56"
          height="8"
          fill={`url(#${gradientId})`}
          fillOpacity="0.3"
        />
        <rect
          x="18"
          y="42"
          width="12"
          height="10"
          rx="2"
          fill={`url(#${gradientId})`}
          fillOpacity="0.6"
        />
        <circle cx="40" cy="50" r="2" fill={`url(#${gradientId})`} />
        <circle cx="46" cy="50" r="2" fill={`url(#${gradientId})`} />
        <circle cx="52" cy="50" r="2" fill={`url(#${gradientId})`} />
        <circle cx="58" cy="50" r="2" fill={`url(#${gradientId})`} />
        <circle cx="60" cy="22" r="10" fill="hsl(var(--background))" />
        <circle cx="60" cy="22" r="8" fill={`url(#${gradientId})`} />
        <path
          d="M55 22l3 3 6-6"
          stroke="white"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    humans: (
      <svg viewBox="0 0 80 80" className="w-full h-full">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--cyan))" />
            <stop offset="100%" stopColor="hsl(var(--purple))" />
          </linearGradient>
        </defs>
        <circle
          cx="40"
          cy="28"
          r="8"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <path
          d="M26 58c0-8 6-14 14-14s14 6 14 14"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <circle
          cx="20"
          cy="32"
          r="6"
          fill={`url(#${gradientId})`}
          fillOpacity="0.4"
        />
        <path
          d="M10 52c0-6 4-10 10-10s10 4 10 10"
          fill={`url(#${gradientId})`}
          fillOpacity="0.4"
        />
        <circle
          cx="60"
          cy="32"
          r="6"
          fill={`url(#${gradientId})`}
          fillOpacity="0.4"
        />
        <path
          d="M50 52c0-6 4-10 10-10s10 4 10 10"
          fill={`url(#${gradientId})`}
          fillOpacity="0.4"
        />
        <line
          x1="28"
          y1="30"
          x2="32"
          y2="28"
          stroke={`url(#${gradientId})`}
          strokeWidth="1"
          strokeOpacity="0.6"
          strokeDasharray="2"
        />
        <line
          x1="52"
          y1="30"
          x2="48"
          y2="28"
          stroke={`url(#${gradientId})`}
          strokeWidth="1"
          strokeOpacity="0.6"
          strokeDasharray="2"
        />
      </svg>
    ),
    shield: (
      <svg viewBox="0 0 80 80" className="w-full h-full">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--cyan))" />
            <stop offset="100%" stopColor="hsl(var(--purple))" />
          </linearGradient>
        </defs>
        <path
          d="M40 10L15 20v18c0 15 10 27 25 32 15-5 25-17 25-32V20L40 10z"
          fill={`url(#${gradientId})`}
          fillOpacity="0.1"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <rect
          x="32"
          y="38"
          width="16"
          height="14"
          rx="2"
          fill={`url(#${gradientId})`}
          fillOpacity="0.6"
        />
        <path
          d="M35 38v-4c0-3 2-5 5-5s5 2 5 5v4"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <circle cx="40" cy="44" r="2" fill="hsl(var(--background))" />
        <rect
          x="39"
          y="44"
          width="2"
          height="4"
          fill="hsl(var(--background))"
        />
      </svg>
    ),
    zap: (
      <svg viewBox="0 0 80 80" className="w-full h-full">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--cyan))" />
            <stop offset="50%" stopColor="hsl(var(--purple))" />
            <stop offset="100%" stopColor="hsl(var(--magenta))" />
          </linearGradient>
        </defs>
        <circle
          cx="44"
          cy="40"
          r="26"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <line
          x1="40"
          y1="16"
          x2="40"
          y2="20"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <line
          x1="40"
          y1="60"
          x2="40"
          y2="64"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <line
          x1="16"
          y1="40"
          x2="20"
          y2="40"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <line
          x1="60"
          y1="40"
          x2="64"
          y2="40"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
        />
        <path
          d="M44 26l-8 12h8l-4 16 12-16h-8l4-12z"
          fill={`url(#${gradientId})`}
        />
      </svg>
    ),
  };

  return illustrations[type] || null;
};

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

export default function FeaturesSection() {
  const t = useTranslations("HomePage");
  const features = [
    {
      illustration: "sms",
      title: t("features.items.sms.title"),
      description: t("features.items.sms.description"),
    },
    {
      illustration: "brain",
      title: t("features.items.brain.title"),
      description: t("features.items.brain.description"),
    },
    {
      illustration: "payment",
      title: t("features.items.payment.title"),
      description: t("features.items.payment.description"),
    },
    {
      illustration: "humans",
      title: t("features.items.humans.title"),
      description: t("features.items.humans.description"),
    },
    {
      illustration: "shield",
      title: t("features.items.shield.title"),
      description: t("features.items.shield.description"),
    },
    {
      illustration: "zap",
      title: t("features.items.zap.title"),
      description: t("features.items.zap.description"),
    },
  ];

  return (
    <section
      id="features"
      className="py-24 md:py-32 bg-background relative overflow-hidden"
    >
      {/* Background decoration */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-cyan/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute top-1/2 right-0 w-96 h-96 bg-purple/5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2" />

      <div className="container mx-auto px-6 relative">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
          className="text-center mb-16"
        >
          {/* The Dot */}
          <motion.div
            className="flex justify-center mb-6"
            animate={{ scale: [1, 1.02, 1], opacity: [1, 0.95, 1] }}
            transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
          >
            <Logo size={56} />
          </motion.div>

          <h2 className="text-headline text-foreground mb-4">
            {t("features.headingPrefix")}{" "}
            <span className="gradient-text">{t("features.headingHighlight")}</span>
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            {t("features.description")}
          </p>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto"
        >
          {features.map((feature, index) => (
            <motion.div
              key={index}
              variants={fadeInUp}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group p-6 rounded-2xl bg-card border border-border/50 hover:border-primary/30 transition-all duration-300 relative overflow-hidden"
            >
              {/* Hover glow effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-cyan/5 to-purple/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

              <div className="relative flex flex-col items-center z-10">
                <div className="w-20 h-20 mb-6 group-hover:scale-105 transition-transform duration-300">
                  <FeatureIllustration type={feature.illustration} />
                </div>
                <h3 className="text-title text-foreground mb-2 group-hover:text-primary transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
