"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy, ExternalLink } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type FeedbackLinkModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  url: string;
  isLoading?: boolean;
};

export default function FeedbackLinkModal({
  open,
  onOpenChange,
  title,
  description,
  url,
  isLoading = false,
}: FeedbackLinkModalProps) {
  const t = useTranslations("FeedbackLinkModal");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>

        <div className="space-y-5">
          <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-border bg-white p-3">
            {url && !isLoading ? (
              <QRCodeSVG
                value={url}
                level="M"
                includeMargin={false}
                className="h-full w-full"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
                {t("generating")}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Input value={url} readOnly placeholder={t("generating")} />
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleCopy}
                disabled={!url || isLoading}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    {t("copied")}
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    {t("copyLink")}
                  </>
                )}
              </Button>
              <Button asChild disabled={!url || isLoading}>
                <a href={url || "#"} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  {t("openLink")}
                </a>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
