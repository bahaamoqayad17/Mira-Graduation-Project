"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import IPhoneMockup from "./IPhoneMockup";
import Logo from "@/components/Logo";
import { useLocale, useTranslations } from "next-intl";

type MessageKind = "customer" | "ai" | "system";

interface WaitlistMessage {
  kind: MessageKind;
  text: string;
}

const TIMING = {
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

const getMessageAlignment = (
  kind: Exclude<MessageKind, "system">,
  isRtl: boolean,
) =>
  kind === "customer"
    ? isRtl
      ? "justify-start"
      : "justify-end"
    : isRtl
      ? "justify-end"
      : "justify-start";

export default function WaitlistSection() {
  const locale = useLocale();
  const t = useTranslations("HomePage");
  const isRtl = locale === "ar";
  const [visibleCount, setVisibleCount] = useState(0);
  const [typingKind, setTypingKind] = useState<"customer" | "ai" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const conversation = useMemo<WaitlistMessage[]>(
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

        await sleep(TIMING.startDelay);

        for (let index = 0; index < conversation.length; index++) {
          if (cancelled) return;

          const message = conversation[index];

          if (message.kind === "system") {
            setTypingKind(null);
            setVisibleCount(index + 1);
            await sleep(TIMING.systemDelay);
            continue;
          }

          setTypingKind(message.kind);
          await sleep(
            message.kind === "ai" ? TIMING.aiTyping : TIMING.customerTyping,
          );
          if (cancelled) return;

          setTypingKind(null);
          setVisibleCount(index + 1);
          await sleep(TIMING.holdAfterMessage);
        }

        await sleep(TIMING.loopPause);
      }
    };

    runLoop();

    return () => {
      cancelled = true;
    };
  }, [conversation]);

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
        <div className="max-w-4xl mx-auto text-center mb-12">
          <div className="flex justify-center mb-6">
            <Logo size={72} />
          </div>
          <h2 className="text-headline text-foreground mb-4">
            {t("preferredTimes.waitlistTitle")}
          </h2>
          <p className="text-muted-foreground max-w-3xl mx-auto">
            {t("preferredTimes.waitlistDescription")}
          </p>
          <p className="text-sm text-muted-foreground/90 mt-3">
            {t("preferredTimes.description")}
          </p>
        </div>

        <div className="flex justify-center">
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
              {conversation.slice(0, visibleCount).map((msg, index) => {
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
                      <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </IPhoneMockup>
        </div>
      </div>
    </section>
  );
}
