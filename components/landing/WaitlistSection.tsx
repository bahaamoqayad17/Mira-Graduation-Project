"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useInView } from "framer-motion";
import { CalendarDays, CheckCircle2, MessageCircleMore, XCircle } from "lucide-react";
import Logo from "@/components/Logo";
import { useTranslations } from "next-intl";
import { useRef } from "react";

const FLOW_TIMING = {
  startDelay: 500,
  stepDelay: 1200,
  holdAfterComplete: 2200,
  resetDelay: 900,
} as const;

const FLOW_SEQUENCE = [
  { step: 1, delay: FLOW_TIMING.startDelay },
  { step: 2, delay: FLOW_TIMING.stepDelay },
  { step: 3, delay: FLOW_TIMING.stepDelay },
  { step: 4, delay: FLOW_TIMING.stepDelay },
  { step: 0, delay: FLOW_TIMING.holdAfterComplete },
  { step: 1, delay: FLOW_TIMING.resetDelay },
] as const;

function WaitlistFlowDemo({
  title,
  caption,
  dayLabel,
  cancelledLabel,
  notifyLabel,
  acceptedLabel,
  filledLabel,
  outgoingMessages,
  acceptedMessage,
}: {
  title: string;
  caption: string;
  dayLabel: string;
  cancelledLabel: string;
  notifyLabel: string;
  acceptedLabel: string;
  filledLabel: string;
  outgoingMessages: string[];
  acceptedMessage: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, margin: "-20% 0px -20% 0px" });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isInView) {
      setStep(0);
      return;
    }

    let timeout: number | undefined;
    let cancelled = false;

    const scheduleStep = (index: number) => {
      const { step: nextStep, delay } = FLOW_SEQUENCE[index];
      timeout = window.setTimeout(() => {
        if (cancelled) return;
        setStep(nextStep);
        scheduleStep((index + 1) % FLOW_SEQUENCE.length);
      }, delay);
    };

    scheduleStep(0);

    return () => {
      cancelled = true;
      if (timeout) window.clearTimeout(timeout);
    };
  }, [isInView]);

  const outboundVisible = step >= 2;
  const acceptedVisible = step >= 3;
  const filledVisible = step >= 4;

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-lg border border-border/70 bg-card/80 p-6 shadow-2xl shadow-primary/5 backdrop-blur"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, hsl(var(--cyan) / 0.09), transparent 34%), radial-gradient(circle at 78% 28%, hsl(var(--purple) / 0.08), transparent 36%)",
        }}
      />

      <div className="relative">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Logo size={34} />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">{title}</p>
            <p className="text-xs text-muted-foreground">{caption}</p>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[0.78fr_1.22fr]">
          <div className="rounded-lg border border-border/70 bg-background/70 p-4">
            <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays className="h-4 w-4 text-primary" />
              <span>{dayLabel}</span>
            </div>

            <motion.div
              animate={{
                borderColor: filledVisible
                  ? "rgba(34,197,94,0.35)"
                  : step >= 1
                    ? "rgba(239,68,68,0.35)"
                    : "rgba(255,255,255,0.08)",
                backgroundColor: filledVisible
                  ? "rgba(34,197,94,0.08)"
                  : step >= 1
                    ? "rgba(239,68,68,0.08)"
                    : "rgba(255,255,255,0.03)",
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="rounded-lg border p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">11:00 AM</p>
                  <p className="mt-1 text-xl font-semibold text-foreground">
                    {filledVisible ? filledLabel : cancelledLabel}
                  </p>
                </div>
                <motion.div
                  initial={false}
                  animate={{ scale: step >= 1 ? 1 : 0.9, opacity: step >= 1 ? 1 : 0.45 }}
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${
                    filledVisible ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"
                  }`}
                >
                  {filledVisible ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                </motion.div>
              </div>
            </motion.div>
          </div>

          <div className="space-y-4">
            <motion.div
              initial={false}
              animate={{ opacity: outboundVisible ? 1 : 0.45, y: outboundVisible ? 0 : 6 }}
              transition={{ duration: 0.3 }}
              className="rounded-lg border border-border/70 bg-background/70 p-4"
            >
              <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                <MessageCircleMore className="h-4 w-4 text-primary" />
                <span>{notifyLabel}</span>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {outgoingMessages.map((message, index) => (
                  <motion.div
                    key={message}
                    initial={false}
                    animate={{
                      opacity: outboundVisible ? 1 : 0,
                      y: outboundVisible ? 0 : 14,
                      x: outboundVisible ? 0 : -10 + index * 10,
                    }}
                    transition={{ duration: 0.35, delay: outboundVisible ? index * 0.12 : 0 }}
                    className="rounded-2xl rounded-bl-md bg-[#2C2C2E] px-3 py-3 text-sm text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
                  >
                    {message}
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={false}
              animate={{ opacity: acceptedVisible ? 1 : 0, y: acceptedVisible ? 0 : 14 }}
              transition={{ duration: 0.35 }}
              className="flex justify-end"
            >
              <div className="max-w-[280px] rounded-2xl rounded-br-md bg-[#0A84FF] px-4 py-3 text-sm text-white shadow-[0_10px_30px_rgba(10,132,255,0.18)]">
                <p className="mb-1 text-[11px] uppercase tracking-[0.14em] text-white/70">
                  {acceptedLabel}
                </p>
                <p>{acceptedMessage}</p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WaitlistSection() {
  const t = useTranslations("HomePage");
  const supportPoints = useMemo(
    () => t.raw("preferredTimes.waitlistSupport") as string[],
    [t],
  );
  const outgoingMessages = useMemo(
    () => t.raw("preferredTimes.waitlistFlow.outgoingMessages") as string[],
    [t],
  );

  return (
    <section className="relative overflow-hidden bg-card py-24 md:py-32">
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute -top-24 left-1/4 h-[420px] w-[420px] blur-3xl"
          style={{
            background:
              "radial-gradient(circle at 35% 35%, hsl(var(--cyan) / 0.14), transparent 70%)",
          }}
        />
        <div
          className="absolute -bottom-24 right-1/4 h-[420px] w-[420px] blur-3xl"
          style={{
            background:
              "radial-gradient(circle at 42% 38%, hsl(var(--purple) / 0.14), transparent 72%)",
          }}
        />
      </div>

      <div className="container relative mx-auto px-5 sm:px-6">
        <div className="mx-auto mb-10 max-w-4xl text-center md:mb-12">
          <div className="mb-6 flex justify-center">
            <Logo size={72} />
          </div>
          <h2 className="mb-4 text-headline text-foreground">
            {t("preferredTimes.waitlistTitle")}
          </h2>
          <div className="mx-auto max-w-2xl space-y-2 text-lg leading-relaxed text-muted-foreground">
            <p>{t("preferredTimes.waitlistIntro.line1")}</p>
            <p>{t("preferredTimes.waitlistIntro.line2")}</p>
            <p>{t("preferredTimes.waitlistIntro.line3")}</p>
          </div>
        </div>

        <div className="mx-auto max-w-5xl">
          <WaitlistFlowDemo
            title={t("preferredTimes.waitlistFlow.title")}
            caption={t("preferredTimes.waitlistFlow.caption")}
            dayLabel={t("preferredTimes.waitlistFlow.dayLabel")}
            cancelledLabel={t("preferredTimes.waitlistFlow.cancelled")}
            notifyLabel={t("preferredTimes.waitlistFlow.notify")}
            acceptedLabel={t("preferredTimes.waitlistFlow.accepted")}
            filledLabel={t("preferredTimes.waitlistFlow.filled")}
            outgoingMessages={outgoingMessages}
            acceptedMessage={t("preferredTimes.waitlistFlow.acceptedMessage")}
          />
        </div>

        <div className="mx-auto mt-8 max-w-3xl space-y-3 text-center md:mt-10">
          {supportPoints.map((point) => (
            <p
              key={point}
              className="text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              {point}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
