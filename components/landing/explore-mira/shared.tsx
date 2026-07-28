"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { ArrowRight } from "lucide-react";
import IPhoneMockup from "@/components/landing/IPhoneMockup";
import {
  IPHONE_MESSAGE_THEMES,
  type PhoneAppearance,
} from "@/components/landing/iphoneMessageTheme";
import { useTheme } from "@/hooks/use-theme";
import { useLoopingTypewriter } from "@/components/landing/use-scripted-conversation-loop";

export type MemoryStep = {
  label: string;
  value: string;
};

export type OperatingStep = {
  label: string;
  value: string;
};

export type CostMetric = {
  label: string;
  value: string;
};

export type ActionPath = {
  title: string;
  summary: string;
  action: string;
  details: string[];
  message?: string;
};

export const fadeInUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-120px" },
  transition: { duration: 0.45, ease: [0.25, 0.1, 0.25, 1] as const },
};

export const FOCUSED_IN_VIEW = {
  once: false,
  amount: 0.28,
} as const;

const getPhoneAppearance = (theme?: string): PhoneAppearance =>
  theme === "dark" ? "dark" : "light";

export const useLoopingStep = (
  count: number,
  intervalMs: number,
  holdMs = 1800,
  enabled = true,
) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setStep(0);
      return;
    }
    if (count <= 1) return;

    const timer = window.setTimeout(() => {
      setStep((current) => (current >= count - 1 ? 0 : current + 1));
    }, step === count - 1 ? holdMs : intervalMs);

    return () => window.clearTimeout(timer);
  }, [count, enabled, holdMs, intervalMs, step]);

  return step;
};

export function TypewriterBridge({
  lines,
}: {
  lines: string[];
}) {
  const bridgeRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(bridgeRef, FOCUSED_IN_VIEW);
  const { completedLines, typed } = useLoopingTypewriter({
    lines,
    enabled: isInView,
  });

  return (
    <section className="px-6 py-14 sm:py-18">
      <motion.div
        ref={bridgeRef}
        className="container mx-auto max-w-3xl text-center"
        {...fadeInUp}
      >
        <div className="mx-auto min-h-[6.5rem] max-w-[34rem] space-y-3 sm:min-h-[7.5rem] sm:max-w-[38rem]">
          {completedLines.map((line) => (
            <p
              key={line}
              className="mx-auto max-w-[32rem] text-2xl font-medium leading-relaxed text-foreground sm:max-w-[36rem] sm:text-3xl"
            >
              {line}
            </p>
          ))}
          <p className="mx-auto max-w-[32rem] text-2xl font-medium leading-relaxed text-foreground sm:max-w-[36rem] sm:text-3xl">
            {typed}
            <span className="ms-1 inline-block h-6 w-[2px] translate-y-1 bg-primary/70 align-baseline" />
          </p>
        </div>
      </motion.div>
    </section>
  );
}

export function SectionShell({
  label,
  title,
  description,
  children,
}: {
  label: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="px-6 py-20 md:py-28">
      <div className="container mx-auto max-w-6xl">
        <motion.div className="mx-auto mb-14 max-w-3xl text-center" {...fadeInUp}>
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.24em] text-primary">
            {label}
          </p>
          <h2 className="text-4xl font-semibold leading-tight text-foreground sm:text-5xl">
            {title}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            {description}
          </p>
        </motion.div>
        {children}
      </div>
    </section>
  );
}

export function IntelligenceFeed({
  title,
  steps,
  activeStep,
}: {
  title: string;
  steps: Array<{ label: string; value: string }>;
  activeStep: number;
}) {
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-lg border border-border/70 bg-card/65 p-4 backdrop-blur sm:p-6 lg:max-w-none">
      <p className="mb-5 text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
        {title}
      </p>
      <div className="space-y-3">
        {steps.map((step, index) => {
          const isVisible = index <= activeStep;
          const isCurrent = index === activeStep;

          return (
            <motion.div
              key={`${step.label}-${step.value}`}
              initial={false}
              animate={{
                opacity: isVisible ? 1 : 0.22,
                x: isVisible ? 0 : -8,
                scale: isCurrent ? 1.01 : 1,
              }}
              transition={{ duration: 0.28 }}
              className={`rounded-md border px-4 py-3 ${
                isCurrent
                  ? "border-primary/40 bg-primary/8"
                  : "border-border/60 bg-background/55"
              }`}
            >
              <p className="text-sm font-medium text-foreground">{step.label}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {step.value}
              </p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function ClientPhone({
  title,
  subtitle,
  inputPlaceholder,
  customerMessage,
  aiMessage,
  revealReply,
}: {
  title: string;
  subtitle: string;
  inputPlaceholder: string;
  customerMessage: string;
  aiMessage: string;
  revealReply: boolean;
}) {
  const { theme } = useTheme();
  const appearance = getPhoneAppearance(theme);
  const phoneTheme = IPHONE_MESSAGE_THEMES[appearance];
  const normalizedCustomerMessage = customerMessage.replace(/\\n/g, "\n");
  const normalizedAiMessage = aiMessage.replace(/\\n/g, "\n");
  const screenBackground = appearance === "dark" ? "bg-[#0d1118]" : "bg-[#f7f7fa]";
  const headerBackground =
    appearance === "dark"
      ? "bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))]"
      : "bg-[linear-gradient(180deg,rgba(17,24,39,0.04),rgba(17,24,39,0.01))]";
  const headerBorder = appearance === "dark" ? "border-white/10" : "border-black/10";
  const headerTitleClass = appearance === "dark" ? "text-white" : "text-slate-900";
  const headerSubtitleClass = appearance === "dark" ? "text-white/55" : "text-slate-500";
  const composerBackground =
    appearance === "dark"
      ? "bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))]"
      : "bg-[linear-gradient(180deg,rgba(15,23,42,0.02),rgba(15,23,42,0.01))]";
  const composerBorder = appearance === "dark" ? "border-white/10" : "border-black/10";
  const composerFieldBorder = appearance === "dark" ? "border-white/10" : "border-black/10";
  const composerFieldBackground = appearance === "dark" ? "bg-black/25" : "bg-white";
  const composerPlaceholderClass = appearance === "dark" ? "text-white/45" : "text-slate-500";

  return (
    <IPhoneMockup
      className="mx-auto max-w-full"
      contentClassName="w-[286px] h-[618px] max-w-full sm:w-[320px] sm:h-[692px] lg:w-[334px] lg:h-[724px]"
      appearance={appearance}
    >
      <div
        className={`absolute inset-0 grid h-full w-full grid-rows-[auto,1fr,auto] overflow-hidden ${screenBackground}`}
      >
        <div className={`w-full border-b px-4 pb-4 pt-12 ${headerBorder} ${headerBackground}`}>
          <p className={`text-sm font-medium ${headerTitleClass}`}>{title}</p>
          <p className={`mt-1 text-xs ${headerSubtitleClass}`}>{subtitle}</p>
        </div>

        <div className="message-scrollbar min-h-0 w-full overflow-y-auto px-4 py-5">
          <div className="flex min-h-full w-full flex-col gap-4">
            <div className="flex justify-end">
              <div
                className="max-w-[84%] whitespace-pre-line rounded-2xl rounded-br-md px-4 py-3 text-sm leading-relaxed"
                style={{
                  background: phoneTheme.sentBubble.background,
                  color: phoneTheme.sentBubble.color,
                }}
              >
                {normalizedCustomerMessage}
              </div>
            </div>

            <motion.div
              initial={false}
              animate={{
                opacity: revealReply ? 1 : 0.18,
                y: revealReply ? 0 : 10,
              }}
              transition={{ duration: 0.35 }}
              className="flex justify-start"
            >
              <div
                className="max-w-[88%] whitespace-pre-line rounded-2xl rounded-bl-md border px-4 py-3 text-sm leading-relaxed"
                style={{
                  background: phoneTheme.receivedBubble.background,
                  color: phoneTheme.receivedBubble.color,
                  borderColor: phoneTheme.receivedBubble.borderColor,
                }}
              >
                {normalizedAiMessage}
              </div>
            </motion.div>
          </div>
        </div>

        <div
          className={`w-full shrink-0 border-t px-4 py-4 ${composerBorder} ${composerBackground}`}
        >
          <div
            className={`flex items-center gap-2 rounded-full border px-3 py-2 ${composerFieldBorder} ${composerFieldBackground}`}
          >
            <span className={`flex-1 text-sm ${composerPlaceholderClass}`}>
              {inputPlaceholder}
            </span>
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full text-white"
              style={{ background: phoneTheme.sendButton }}
            >
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </IPhoneMockup>
  );
}
