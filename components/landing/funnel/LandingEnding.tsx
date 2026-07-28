"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Scissors } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export default function LandingEnding() {
  const t = useTranslations("FunnelLanding");
  const router = useRouter();
  const endingCopy = useMemo(() => {
    try {
      return t.raw("ending") as {
        badge: string;
        title: string;
        subtitle: string;
        messageLines: string[];
        outcomeLines: string[];
        ctaTitle: string;
        ctaButton: string;
      };
    } catch {
      return null;
    }
  }, [t]);
  const messageLines = useMemo(() => endingCopy?.messageLines ?? [], [endingCopy]);
  const outcomeLines = useMemo(() => endingCopy?.outcomeLines ?? [], [endingCopy]);
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, {
    once: true,
    amount: 0.45,
    margin: "-10% 0px -10% 0px",
  });
  const [lineIndex, setLineIndex] = useState(0);
  const [text, setText] = useState("");
  const [completedLines, setCompletedLines] = useState<string[]>([]);
  const [showSignature, setShowSignature] = useState(false);
  const [showOutcomeLines, setShowOutcomeLines] = useState(false);
  const [visibleOutcomeCount, setVisibleOutcomeCount] = useState(0);
  const [showCta, setShowCta] = useState(false);

  useEffect(() => {
    if (!isInView) return;

    let timeout = window.setTimeout(() => {}, 0);
    const currentLine = messageLines[lineIndex] ?? "";

    if (lineIndex < messageLines.length && text.length < currentLine.length) {
      timeout = window.setTimeout(() => {
        setText(currentLine.slice(0, text.length + 1));
      }, currentLine[text.length] === " " ? 58 : 38);
      return () => window.clearTimeout(timeout);
    }

    if (lineIndex < messageLines.length - 1) {
      timeout = window.setTimeout(() => {
        setCompletedLines((current) => [...current, currentLine]);
        setLineIndex((current) => current + 1);
        setText("");
      }, 1050);
      return () => window.clearTimeout(timeout);
    }

    if (
      lineIndex === messageLines.length - 1 &&
      text === currentLine &&
      !showSignature
    ) {
      timeout = window.setTimeout(() => {
        setCompletedLines((current) =>
          current[current.length - 1] === currentLine
            ? current
            : [...current, currentLine],
        );
        setText("");
        setShowSignature(true);
      }, 1350);
      return () => window.clearTimeout(timeout);
    }

    if (showSignature && !showOutcomeLines) {
      timeout = window.setTimeout(() => {
        setShowOutcomeLines(true);
      }, 900);
      return () => window.clearTimeout(timeout);
    }

    if (showOutcomeLines && visibleOutcomeCount < outcomeLines.length) {
      timeout = window.setTimeout(() => {
        setVisibleOutcomeCount((current) => current + 1);
      }, 900);
      return () => window.clearTimeout(timeout);
    }

    if (showOutcomeLines && visibleOutcomeCount === outcomeLines.length && !showCta) {
      timeout = window.setTimeout(() => {
        setShowCta(true);
      }, 1900);
    }

    return () => window.clearTimeout(timeout);
  }, [
    isInView,
    lineIndex,
    messageLines,
    outcomeLines,
    showCta,
    showOutcomeLines,
    showSignature,
    text,
    visibleOutcomeCount,
  ]);

  return (
    <section ref={sectionRef} className="relative px-5 py-14 sm:px-6 sm:py-18">
      <div className="container mx-auto overflow-hidden rounded-lg border border-border/70 bg-card/80 p-8 shadow-2xl shadow-primary/5 backdrop-blur sm:p-12">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-xs font-medium text-primary">
            <Scissors className="h-3.5 w-3.5" />
            {endingCopy?.badge ?? ""}
          </div>

          <h2 className="text-4xl font-semibold leading-tight text-foreground sm:text-6xl">
            {endingCopy?.title ?? ""}
          </h2>
          <p className="mt-4 text-2xl font-medium text-foreground/88 sm:text-3xl">
            {endingCopy?.subtitle ?? ""}
          </p>

          <div className="mx-auto mt-10 max-w-3xl rounded-xl border border-border/60 bg-background/55 px-5 py-6 text-start shadow-lg shadow-primary/5 sm:px-7">
            <div className="space-y-3">
              {completedLines.map((line) => (
                <p
                  key={line}
                  className="text-base leading-relaxed text-muted-foreground sm:text-lg"
                >
                  {line}
                </p>
              ))}
              {!showSignature ? (
                <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                  {text}
                  <span className="ms-1 inline-block h-[1.05em] w-px animate-pulse bg-foreground/55 align-[-0.15em]" />
                </p>
              ) : null}
            </div>

            {showSignature ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="mt-6 flex justify-end"
              >
                <Image
                  src="/signatures/lucien-faber-signature.png"
                  alt="Lucien Faber signature"
                  width={360}
                  height={104}
                  className="h-auto w-[220px] opacity-90 brightness-95 sm:w-[280px] lg:w-[320px]"
                  priority={false}
                />
              </motion.div>
            ) : null}
          </div>

          {showOutcomeLines ? (
            <div className="mt-10 space-y-3">
              {outcomeLines.slice(0, visibleOutcomeCount).map((line, index) => (
                <motion.p
                  key={line}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className={`font-semibold tracking-tight text-foreground ${
                    index === 2 ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"
                  }`}
                >
                  {line}
                </motion.p>
              ))}
            </div>
          ) : null}

          {showCta ? (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="mt-12"
            >
              <p className="text-2xl font-medium text-foreground sm:text-3xl">
                {endingCopy?.ctaTitle ?? ""}
              </p>
              <div className="mt-6 flex items-center justify-center">
                <motion.div
                  animate={{
                    boxShadow: [
                      "0 4px 20px -5px hsl(var(--cyan) / 0.4), 0 8px 30px -10px hsl(var(--purple) / 0.3)",
                      "0 6px 30px -5px hsl(var(--cyan) / 0.6), 0 12px 40px -10px hsl(var(--purple) / 0.5)",
                      "0 4px 20px -5px hsl(var(--cyan) / 0.4), 0 8px 30px -10px hsl(var(--purple) / 0.3)",
                    ],
                  }}
                  transition={{
                    duration: 2,
                    ease: "easeInOut",
                    repeat: Infinity,
                  }}
                  className="rounded-full"
                >
                  <Button
                    type="button"
                    onClick={() => router.push("/setup-mira")}
                    className="min-h-[52px] rounded-full px-7 text-sm font-semibold uppercase tracking-[0.18em] text-white transition-all duration-300 hover:scale-[1.02]"
                    style={{
                      background:
                        "linear-gradient(135deg, hsl(var(--cyan)) 0%, hsl(var(--purple)) 100%)",
                    }}
                  >
                    {endingCopy?.ctaButton ?? ""}
                  </Button>
                </motion.div>
              </div>
            </motion.div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
