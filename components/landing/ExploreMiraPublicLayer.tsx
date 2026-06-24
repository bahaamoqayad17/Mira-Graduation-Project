"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Compass, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const storageKey = "mira_explore_intro_seen";

const fadeInUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.45, ease: [0.25, 0.1, 0.25, 1] as const },
};

export function ExploreMiraIntroModal() {
  const t = useTranslations("ExploreMiraPublic");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (window.sessionStorage.getItem(storageKey) !== "true") {
      setOpen(true);
    }
  }, []);

  const beginExploring = () => {
    window.sessionStorage.setItem(storageKey, "true");
    setOpen(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      window.sessionStorage.setItem(storageKey, "true");
    }
    setOpen(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-xl border-border/70 bg-background/95 p-0 backdrop-blur">
        <div className="p-6 sm:p-8">
          <DialogHeader className="text-center sm:text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Logo size={46} />
            </div>
            <DialogTitle className="text-2xl leading-tight">
              {t("intro.title")}
            </DialogTitle>
            <DialogDescription className="whitespace-pre-line text-base leading-relaxed">
              {t("intro.message")}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-7 flex justify-center">
            <Button className="btn-gradient" size="lg" onClick={beginExploring}>
              {t("intro.action")}
              <ArrowRight className="ms-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ExploreSetupCTA({
  variant = "default",
}: {
  variant?: "default" | "soft";
}) {
  const t = useTranslations("ExploreMiraPublic");
  const router = useRouter();

  return (
    <section className="relative overflow-hidden px-6 py-12">
      <motion.div
        className={`container mx-auto max-w-5xl rounded-lg border border-border/70 px-5 py-6 sm:px-7 ${
          variant === "soft"
            ? "bg-card/55"
            : "bg-gradient-to-r from-primary/10 via-card/80 to-accent/10"
        }`}
        {...fadeInUp}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {t("inline.eyebrow")}
            </div>
            <h2 className="text-2xl font-semibold text-foreground">
              {t("inline.title")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {t("inline.description")}
            </p>
          </div>
          <Button
            className="btn-gradient shrink-0"
            size="lg"
            onClick={() => router.push("/setup-mira")}
          >
            {t("inline.action")}
            <ArrowRight className="ms-2 h-4 w-4" />
          </Button>
        </div>
      </motion.div>
    </section>
  );
}

export function ExploreClosingCTA() {
  const t = useTranslations("ExploreMiraPublic");
  const router = useRouter();

  return (
    <section className="relative overflow-hidden px-6 py-24 md:py-32">
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 45% 40%, hsl(var(--primary) / 0.16), transparent 68%)",
        }}
      />
      <motion.div
        className="container relative mx-auto max-w-3xl text-center"
        {...fadeInUp}
      >
        <div className="mb-7 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Compass className="h-7 w-7 text-primary" />
          </div>
        </div>
        <h2 className="text-4xl font-semibold leading-tight text-foreground sm:text-5xl">
          {t("closing.title")}
        </h2>
        <p className="mx-auto mt-5 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-muted-foreground">
          {t("closing.message")}
        </p>
        <div className="mt-9 flex justify-center">
          <Button
            className="btn-gradient h-12 px-8"
            size="lg"
            onClick={() => router.push("/setup-mira")}
          >
            {t("closing.action")}
            <ArrowRight className="ms-2 h-4 w-4" />
          </Button>
        </div>
      </motion.div>
    </section>
  );
}
