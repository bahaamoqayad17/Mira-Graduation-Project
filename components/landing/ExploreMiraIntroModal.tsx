"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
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
