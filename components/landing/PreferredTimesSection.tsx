"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import IPhoneMockup from "./IPhoneMockup";
import Logo from "@/components/Logo";
import { useLocale, useTranslations } from "next-intl";

type MessageSide = "customer" | "ai";
type WaitlistMessageKind = "customer" | "ai" | "system";

interface PreferredMessage {
  side: MessageSide;
  text: string;
}

interface WaitlistMessage {
  kind: WaitlistMessageKind;
  text: string;
}

const PREFERRED_TIMING = {
  startDelay: 900,
  customerTyping: 700,
  aiTyping: 1300,
  holdAfterMessage: 1400,
  loopPause: 3500,
} as const;

const WAITLIST_TIMING = {
  startDelay: 1000,
  customerTyping: 700,
  aiTyping: 1400,
  systemDelay: 1000,
  holdAfterMessage: 1400,
  loopPause: 3800,
} as const;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const getMessageAlignment = (side: MessageSide, isRtl: boolean) =>
  side === "customer"
    ? isRtl
      ? "justify-start"
      : "justify-end"
    : isRtl
      ? "justify-end"
      : "justify-start";

function PreferredTimesDemoPhone() {
  const locale = useLocale();
  const t = useTranslations("HomePage");
  const isRtl = locale === "ar";
  const [visibleCount, setVisibleCount] = useState(0);
  const [typingSide, setTypingSide] = useState<MessageSide | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const preferredConversation = useMemo<PreferredMessage[]>(
    () => [
      {
        side: "ai",
        text: t("preferredTimes.preferredConversation.aiQuestion"),
      },
      {
        side: "customer",
        text: t("preferredTimes.preferredConversation.customerYes"),
      },
      {
        side: "ai",
        text: t("preferredTimes.preferredConversation.aiBooked"),
      },
    ],
    [t],
  );

  useEffect(() => {
    if (!containerRef.current) return;
    requestAnimationFrame(() => {
      containerRef.current?.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: "smooth",
      });
    });
  }, [visibleCount, typingSide]);

  useEffect(() => {
    let cancelled = false;

    const runLoop = async () => {
      while (!cancelled) {
        const container = containerRef.current;
        if (container) {
          container.scrollTo({ top: 0, behavior: "auto" });
        }

        setVisibleCount(0);
        setTypingSide(null);

        await sleep(PREFERRED_TIMING.startDelay);

        for (let index = 0; index < preferredConversation.length; index++) {
          if (cancelled) return;

          const message = preferredConversation[index];
          setTypingSide(message.side);
          await sleep(
            message.side === "ai"
              ? PREFERRED_TIMING.aiTyping
              : PREFERRED_TIMING.customerTyping,
          );
          if (cancelled) return;

          setTypingSide(null);
          setVisibleCount(index + 1);
          await sleep(PREFERRED_TIMING.holdAfterMessage);
        }

        await sleep(PREFERRED_TIMING.loopPause);
      }
    };

    runLoop();

    return () => {
      cancelled = true;
    };
  }, [preferredConversation]);

  return (
    <IPhoneMockup>
      <div className="bg-secondary/30 px-4 py-3 pt-14 flex items-center gap-3 border-b border-border/50">
        <div className="relative w-10 h-10">
          <Logo size={40} className="w-10 h-10" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">
            {t("common.phoneTitle")}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("preferredTimes.preferredDemo")}
          </p>
        </div>
      </div>

      <div
        ref={containerRef}
        className="h-[460px] p-4 pb-20 space-y-3 overflow-y-auto message-scrollbar"
      >
        {preferredConversation.slice(0, visibleCount).map((msg, index) => (
          <motion.div
            key={`${msg.side}-${index}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className={`flex ${getMessageAlignment(msg.side, isRtl)}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${
                msg.side === "customer"
                  ? "text-white rounded-br-md"
                  : "bg-muted/80 text-foreground rounded-bl-md"
              }`}
              style={{
                background:
                  msg.side === "customer"
                    ? "linear-gradient(135deg, hsl(var(--cyan)) 0%, hsl(var(--purple)) 100%)"
                    : undefined,
              }}
            >
              <p className="text-start text-sm leading-relaxed whitespace-pre-line">
                {msg.text}
              </p>
            </div>
          </motion.div>
        ))}

        {typingSide && (
          <div className={`flex ${getMessageAlignment(typingSide, isRtl)}`}>
            <div className="bg-secondary/60 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" />
                <span
                  className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce"
                  style={{ animationDelay: "300ms" }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </IPhoneMockup>
  );
}

function WaitlistDemoPhone() {
  const locale = useLocale();
  const t = useTranslations("HomePage");
  const isRtl = locale === "ar";
  const [visibleCount, setVisibleCount] = useState(0);
  const [typingKind, setTypingKind] = useState<"customer" | "ai" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const waitlistConversation = useMemo<WaitlistMessage[]>(
    () => [
      {
        kind: "customer",
        text: t("preferredTimes.waitlistConversation.customerRequest"),
      },
      {
        kind: "ai",
        text: t("preferredTimes.waitlistConversation.aiWaitlist"),
      },
      {
        kind: "customer",
        text: t("preferredTimes.waitlistConversation.customerAccept"),
      },
      {
        kind: "system",
        text: t("preferredTimes.waitlistConversation.later"),
      },
      {
        kind: "ai",
        text: t("preferredTimes.waitlistConversation.aiOpening"),
      },
    ],
    [t],
  );

  useEffect(() => {
    if (!containerRef.current) return;
    requestAnimationFrame(() => {
      containerRef.current?.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: "smooth",
      });
    });
  }, [visibleCount, typingKind]);

  useEffect(() => {
    let cancelled = false;

    const runLoop = async () => {
      while (!cancelled) {
        const container = containerRef.current;
        if (container) {
          container.scrollTo({ top: 0, behavior: "auto" });
        }

        setVisibleCount(0);
        setTypingKind(null);

        await sleep(WAITLIST_TIMING.startDelay);

        for (let index = 0; index < waitlistConversation.length; index++) {
          if (cancelled) return;

          const message = waitlistConversation[index];

          if (message.kind === "system") {
            setTypingKind(null);
            setVisibleCount(index + 1);
            await sleep(WAITLIST_TIMING.systemDelay);
            continue;
          }

          setTypingKind(message.kind);
          await sleep(
            message.kind === "ai"
              ? WAITLIST_TIMING.aiTyping
              : WAITLIST_TIMING.customerTyping,
          );
          if (cancelled) return;

          setTypingKind(null);
          setVisibleCount(index + 1);
          await sleep(WAITLIST_TIMING.holdAfterMessage);
        }

        await sleep(WAITLIST_TIMING.loopPause);
      }
    };

    runLoop();

    return () => {
      cancelled = true;
    };
  }, [waitlistConversation]);

  return (
    <IPhoneMockup>
      <div className="bg-secondary/30 px-4 py-3 pt-14 flex items-center gap-3 border-b border-border/50">
        <div className="relative w-10 h-10">
          <Logo size={40} className="w-10 h-10" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">
            {t("common.phoneTitle")}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("preferredTimes.waitlistDemo")}
          </p>
        </div>
      </div>

      <div
        ref={containerRef}
        className="h-[460px] p-4 pb-20 space-y-3 overflow-y-auto message-scrollbar"
      >
        {waitlistConversation.slice(0, visibleCount).map((msg, index) => {
          if (msg.kind === "system") {
            return (
              <motion.div
                key={`system-${index}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.22 }}
                className="flex justify-center"
              >
                <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground/80">
                  {msg.text}
                </span>
              </motion.div>
            );
          }

          return (
            <motion.div
              key={`${msg.kind}-${index}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              className={`flex ${getMessageAlignment(msg.kind, isRtl)}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${
                  msg.kind === "customer"
                    ? "text-white rounded-br-md"
                    : "bg-muted/80 text-foreground rounded-bl-md"
                }`}
                style={{
                  background:
                    msg.kind === "customer"
                      ? "linear-gradient(135deg, hsl(var(--cyan)) 0%, hsl(var(--purple)) 100%)"
                      : undefined,
                }}
              >
                <p className="text-start text-sm leading-relaxed whitespace-pre-line">
                  {msg.text}
                </p>
              </div>
            </motion.div>
          );
        })}

        {typingKind && (
          <div className={`flex ${getMessageAlignment(typingKind, isRtl)}`}>
            <div className="bg-secondary/60 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" />
                <span
                  className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce"
                  style={{ animationDelay: "300ms" }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </IPhoneMockup>
  );
}

export default function PreferredTimesSection() {
  const t = useTranslations("HomePage");

  return (
    <section className="py-24 md:py-32 bg-card relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute -top-24 left-1/4 w-[420px] h-[420px] blur-3xl"
          style={{
            background:
              "radial-gradient(circle at 35% 35%, hsl(var(--cyan) / 0.14), transparent 70%)",
          }}
        />
        <div
          className="absolute -bottom-24 right-1/4 w-[420px] h-[420px] blur-3xl"
          style={{
            background:
              "radial-gradient(circle at 42% 38%, hsl(var(--purple) / 0.14), transparent 72%)",
          }}
        />
      </div>

      <div className="container mx-auto px-6 relative">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <div className="flex justify-center mb-6">
            <Logo size={72} />
          </div>
          <h2 className="text-headline text-foreground mb-4">
            {t("preferredTimes.heading")}
          </h2>
          <p className="text-muted-foreground">
            {t("preferredTimes.description")}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-14 items-start">
          <div>
            <div className="text-center mb-8">
              <h3 className="text-title text-foreground mb-3">
                {t("preferredTimes.preferredTitle")}
              </h3>
              <p className="text-muted-foreground max-w-xl mx-auto">
                {t("preferredTimes.preferredDescription")}
              </p>
            </div>
            <div className="flex justify-center">
              <PreferredTimesDemoPhone />
            </div>
          </div>

          <div>
            <div className="text-center mb-8">
              <h3 className="text-title text-foreground mb-3">
                {t("preferredTimes.waitlistTitle")}
              </h3>
              <p className="text-muted-foreground max-w-xl mx-auto">
                {t("preferredTimes.waitlistDescription")}
              </p>
              {/* <p className="text-sm text-muted-foreground/90 mt-3">
                It doesn&apos;t notify. It fills.
              </p> */}
            </div>
            <div className="flex justify-center">
              <WaitlistDemoPhone />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
