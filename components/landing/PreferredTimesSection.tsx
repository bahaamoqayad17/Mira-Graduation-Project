"use client";

import { useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import IPhoneMockup from "./IPhoneMockup";
import { IPHONE_MESSAGE_THEME } from "./iphoneMessageTheme";
import Logo from "@/components/Logo";
import { useLocale, useTranslations } from "next-intl";
import { Send } from "lucide-react";
import {
  useScriptedConversationLoop,
  type ScriptedConversationItem,
} from "./use-scripted-conversation-loop";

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

const getMessageAlignment = (
  side: MessageSide | WaitlistMessageKind,
  isRtl: boolean,
) =>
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
  const containerRef = useRef<HTMLDivElement>(null);
  const preferredConversation = useMemo<
    Array<PreferredMessage & ScriptedConversationItem<MessageSide>>
  >(
    () => [
      {
        side: "ai",
        text: t("preferredTimes.preferredConversation.aiQuestion"),
        kind: "ai",
        typingMs: PREFERRED_TIMING.aiTyping,
        holdMs: PREFERRED_TIMING.holdAfterMessage,
      },
      {
        side: "customer",
        text: t("preferredTimes.preferredConversation.customerYes"),
        kind: "customer",
        typingMs: PREFERRED_TIMING.customerTyping,
        holdMs: PREFERRED_TIMING.holdAfterMessage,
      },
      {
        side: "ai",
        text: t("preferredTimes.preferredConversation.aiBooked"),
        kind: "ai",
        typingMs: PREFERRED_TIMING.aiTyping,
        holdMs: PREFERRED_TIMING.holdAfterMessage,
      },
    ],
    [t],
  );
  const { visibleCount, typingKind: typingSide } =
    useScriptedConversationLoop<MessageSide>({
      items: preferredConversation,
      startDelay: PREFERRED_TIMING.startDelay,
      loopPause: PREFERRED_TIMING.loopPause,
      getTypingDuration: (item) => item.typingMs ?? 0,
      getHoldDuration: (item) => item.holdMs ?? 0,
    });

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
    const container = containerRef.current;
    if (!container || visibleCount !== 0 || typingSide !== null) return;

    container.scrollTo({ top: 0, behavior: "auto" });
  }, [typingSide, visibleCount]);

  return (
    <IPhoneMockup>
      <div className="flex h-full flex-col">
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
        className="message-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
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
                  ? "rounded-br-md text-white"
                  : "rounded-bl-md border text-white"
              }`}
              style={{
                background:
                  msg.side === "customer"
                    ? IPHONE_MESSAGE_THEME.sentBubble.background
                    : IPHONE_MESSAGE_THEME.receivedBubble.background,
                borderColor:
                  msg.side === "customer"
                    ? "transparent"
                    : IPHONE_MESSAGE_THEME.receivedBubble.borderColor,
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
            <div
              className="rounded-2xl rounded-bl-md border px-4 py-3"
              style={{
                background: IPHONE_MESSAGE_THEME.typingBubble.background,
                borderColor: IPHONE_MESSAGE_THEME.typingBubble.borderColor,
              }}
            >
              <div className="flex gap-1">
                <span
                  className="h-2 w-2 rounded-full animate-bounce"
                  style={{ background: IPHONE_MESSAGE_THEME.typingDot }}
                />
                <span
                  className="h-2 w-2 rounded-full animate-bounce"
                  style={{ background: IPHONE_MESSAGE_THEME.typingDot, animationDelay: "150ms" }}
                />
                <span
                  className="h-2 w-2 rounded-full animate-bounce"
                  style={{ background: IPHONE_MESSAGE_THEME.typingDot, animationDelay: "300ms" }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="shrink-0 border-t border-border/50 bg-card/30 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-10 flex-1 items-center rounded-full bg-secondary/50 px-4">
            <span className="block text-start text-sm text-muted-foreground">
              {t("hero.inputPlaceholder")}
            </span>
          </div>
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white"
            style={{ background: IPHONE_MESSAGE_THEME.sendButton }}
          >
            <Send className={`h-4 w-4 ${isRtl ? "-scale-x-100" : ""}`} />
          </button>
        </div>
      </div>
      </div>
    </IPhoneMockup>
  );
}

function WaitlistDemoPhone() {
  const locale = useLocale();
  const t = useTranslations("HomePage");
  const isRtl = locale === "ar";
  const containerRef = useRef<HTMLDivElement>(null);
  const waitlistConversation = useMemo<
    Array<WaitlistMessage & ScriptedConversationItem<WaitlistMessageKind>>
  >(
    () => [
      {
        kind: "customer",
        text: t("preferredTimes.waitlistConversation.customerRequest"),
        typingMs: WAITLIST_TIMING.customerTyping,
        holdMs: WAITLIST_TIMING.holdAfterMessage,
      },
      {
        kind: "ai",
        text: t("preferredTimes.waitlistConversation.aiWaitlist"),
        typingMs: WAITLIST_TIMING.aiTyping,
        holdMs: WAITLIST_TIMING.holdAfterMessage,
      },
      {
        kind: "customer",
        text: t("preferredTimes.waitlistConversation.customerAccept"),
        typingMs: WAITLIST_TIMING.customerTyping,
        holdMs: WAITLIST_TIMING.holdAfterMessage,
      },
      {
        kind: "system",
        text: t("preferredTimes.waitlistConversation.later"),
        skipTyping: true,
        holdMs: WAITLIST_TIMING.systemDelay,
      },
      {
        kind: "ai",
        text: t("preferredTimes.waitlistConversation.aiOpening"),
        typingMs: WAITLIST_TIMING.aiTyping,
        holdMs: WAITLIST_TIMING.holdAfterMessage,
      },
    ],
    [t],
  );
  const { visibleCount, typingKind } =
    useScriptedConversationLoop<WaitlistMessageKind>({
      items: waitlistConversation,
      startDelay: WAITLIST_TIMING.startDelay,
      loopPause: WAITLIST_TIMING.loopPause,
      getTypingDuration: (item) => item.typingMs ?? 0,
      getHoldDuration: (item) => item.holdMs ?? 0,
    });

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
    const container = containerRef.current;
    if (!container || visibleCount !== 0 || typingKind !== null) return;

    container.scrollTo({ top: 0, behavior: "auto" });
  }, [typingKind, visibleCount]);

  return (
    <IPhoneMockup>
      <div className="flex h-full flex-col">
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
        className="message-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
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
                        ? "rounded-br-md text-white"
                        : "rounded-bl-md border text-white"
                    }`}
                    style={{
                      background:
                        msg.kind === "customer"
                          ? IPHONE_MESSAGE_THEME.sentBubble.background
                          : IPHONE_MESSAGE_THEME.receivedBubble.background,
                      borderColor:
                        msg.kind === "customer"
                          ? "transparent"
                          : IPHONE_MESSAGE_THEME.receivedBubble.borderColor,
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
            <div
              className="rounded-2xl rounded-bl-md border px-4 py-3"
              style={{
                background: IPHONE_MESSAGE_THEME.typingBubble.background,
                borderColor: IPHONE_MESSAGE_THEME.typingBubble.borderColor,
              }}
            >
              <div className="flex gap-1">
                <span
                  className="h-2 w-2 rounded-full animate-bounce"
                  style={{ background: IPHONE_MESSAGE_THEME.typingDot }}
                />
                <span
                  className="h-2 w-2 rounded-full animate-bounce"
                  style={{ background: IPHONE_MESSAGE_THEME.typingDot, animationDelay: "150ms" }}
                />
                <span
                  className="h-2 w-2 rounded-full animate-bounce"
                  style={{ background: IPHONE_MESSAGE_THEME.typingDot, animationDelay: "300ms" }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="shrink-0 border-t border-border/50 bg-card/30 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-10 flex-1 items-center rounded-full bg-secondary/50 px-4">
            <span className="block text-start text-sm text-muted-foreground">
              {t("hero.inputPlaceholder")}
            </span>
          </div>
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white"
            style={{ background: IPHONE_MESSAGE_THEME.sendButton }}
          >
            <Send className={`h-4 w-4 ${isRtl ? "-scale-x-100" : ""}`} />
          </button>
        </div>
      </div>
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
