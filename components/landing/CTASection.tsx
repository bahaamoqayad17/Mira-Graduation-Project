"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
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

export default function CTASection() {
  const router = useRouter();
  const t = useTranslations("HomePage");

  return (
    <section className="py-24 md:py-32 bg-background relative overflow-hidden">
      <div
        className="pointer-events-none absolute top-1/2 left-1/4 w-[420px] h-[420px] -translate-y-1/2 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 40% 35%, hsl(var(--cyan) / 0.16), transparent 66%)",
        }}
      />
      <div
        className="pointer-events-none absolute top-1/2 right-1/4 w-[420px] h-[420px] -translate-y-1/2 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 45% 40%, hsl(var(--purple) / 0.16), transparent 68%)",
        }}
      />

      <div className="container mx-auto px-6 relative">
        <motion.div
          className="max-w-3xl mx-auto text-center"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
        >
          <motion.div
            className="flex justify-center mb-8"
            animate={{ scale: [1, 1.02, 1], opacity: [1, 0.95, 1] }}
            transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
          >
            <Logo />
          </motion.div>

          <h2 className="text-headline text-foreground mb-6">
            {t("cta.title")}
          </h2>
          <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
            {t("cta.description")}
          </p>

          <div className="flex items-center justify-center">
            <Button
              size="lg"
              className="btn-gradient group px-8 h-12"
              onClick={() => router.push("/setup-mira")}
            >
              {t("common.requestAccess")}
              <ArrowRight className="ms-2 h-4 w-4 group-hover:translate-x-1 transition-transform rtl:group-hover:-translate-x-1" />
            </Button>
          </div>

          <p className="text-sm text-muted-foreground mt-8">
            {t("cta.note")}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
