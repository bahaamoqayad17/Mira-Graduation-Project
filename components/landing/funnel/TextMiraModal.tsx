"use client";

import { Clipboard, CheckCircle2, Download, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { TextMiraPrompt } from "./types";

export default function TextMiraModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("FunnelLanding");
  const prompts = (() => {
    try {
      return t.raw("textMiraModal.prompts") as TextMiraPrompt[];
    } catch {
      return [];
    }
  })();
  const steps = (() => {
    try {
      return t.raw("textMiraModal.steps") as string[];
    } catch {
      return [];
    }
  })();
  const testNumber = "+1 (848) 266 - 5994";
  const smsNumber = testNumber.replace(/[^\d+]/g, "");
  const vcard = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "FN:MIRA Demo",
    `TEL:${smsNumber}`,
    "END:VCARD",
  ].join("\n");
  const contactHref = `data:text/vcard;charset=utf-8,${encodeURIComponent(vcard)}`;

  const copyNumber = async () => {
    await navigator.clipboard?.writeText(testNumber);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto border-border/70 bg-background/95 p-0 backdrop-blur">
        <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
          <div className="border-b border-border bg-card/70 p-6 lg:border-b-0 lg:border-e">
            <DialogHeader>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <MessageCircle className="h-5 w-5 text-primary" />
              </div>
              <DialogTitle className="text-2xl leading-tight">
                {t("textMiraModal.title")}
              </DialogTitle>
              <DialogDescription className="text-base leading-relaxed">
                {t("textMiraModal.description")}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-6 rounded-lg border border-border bg-background/70 p-4">
              <p className="text-sm text-muted-foreground">
                {t("textMiraModal.numberLabel")}
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
                {testNumber}
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                <Button asChild className="btn-gradient text-xs">
                  <a href={`sms:${smsNumber}`}>
                    <MessageCircle className="h-4 w-4" />
                    {t("textMiraModal.actions.openSms")}
                  </a>
                </Button>
                <Button type="button" variant="outline" onClick={copyNumber}>
                  <Clipboard className="me-2 h-4 w-4" />
                  {t("textMiraModal.actions.copy")}
                </Button>
                <Button asChild variant="outline">
                  <a href={contactHref} download="mira-demo.vcf">
                    <Download className="me-2 h-4 w-4" />
                    {t("textMiraModal.actions.save")}
                  </a>
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6">
            <div>
              <p className="mb-3 text-sm font-medium text-foreground">
                {t("textMiraModal.tryTitle")}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {prompts.map((prompt) => (
                  <div
                    key={prompt.title}
                    className="rounded-lg border border-border bg-card/60 p-3"
                  >
                    <p className="text-sm font-medium">{prompt.title}</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      "{prompt.prompt}"
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-medium text-foreground">
                {t("textMiraModal.howTitle")}
              </p>
              <div className="space-y-3">
                {steps.map((step, index) => (
                  <div key={step} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                      {index + 1}
                    </span>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {step}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-primary/20 bg-primary/10 p-4">
              <div className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t("textMiraModal.note")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
