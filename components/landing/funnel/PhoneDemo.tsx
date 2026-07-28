"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { ArrowUp, Mic, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "@/hooks/use-theme";
import IPhoneMockup from "@/components/landing/IPhoneMockup";
import {
  IPHONE_MESSAGE_THEMES,
  type PhoneAppearance,
} from "@/components/landing/iphoneMessageTheme";
import {
  AnimatedPhoneKeyboard,
  FOCUSED_IN_VIEW,
  PHONE_UI_THEMES,
  PhoneFloatingChrome,
  PhoneTopFrost,
  getPhoneAppearance,
  getPressedKeyId,
} from "./shared";
import type { PhoneMessage } from "./types";

export default function PhoneDemo() {
  const locale = useLocale();
  const t = useTranslations("FunnelLanding");
  const { theme } = useTheme();
  const isRtl = locale === "ar";
  const phoneAppearance = getPhoneAppearance(theme);
  const phoneTheme = IPHONE_MESSAGE_THEMES[phoneAppearance];
  const uiTheme = PHONE_UI_THEMES[phoneAppearance];
  const messages = useMemo(() => t.raw("phone.messages") as PhoneMessage[], [t]);
  const phoneRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(phoneRef, FOCUSED_IN_VIEW);
  const [visibleMessages, setVisibleMessages] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [composerText, setComposerText] = useState("");
  const [cursorVisible, setCursorVisible] = useState(true);
  const [isPreparingSend, setIsPreparingSend] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isInView) {
      setVisibleMessages(0);
      setIsTyping(false);
      setComposerText("");
      setIsPreparingSend(false);
      setActiveKey(null);
      return;
    }

    let cancelled = false;
    let timer: number | undefined;

    const play = async () => {
      for (let index = 0; index < messages.length; index += 1) {
        if (cancelled) return;
        const nextMessage = messages[index];

        if (nextMessage.sender === "client") {
          setComposerText("");
          await new Promise<void>((resolve) => {
            let charIndex = 0;
            const normalized = nextMessage.text.replace(/\n/g, " ");

            const typeNext = () => {
              if (cancelled) return resolve();
              if (charIndex < normalized.length) {
                const nextCharacter = normalized[charIndex];
                setComposerText(normalized.slice(0, charIndex + 1));
                setActiveKey(getPressedKeyId(nextCharacter));
                charIndex += 1;
                timer = window.setTimeout(
                  typeNext,
                  normalized[charIndex - 1] === " " ? 110 : 78,
                );
                return;
              }
              setActiveKey(null);
              resolve();
            };

            timer = window.setTimeout(typeNext, 360);
          });

          if (cancelled) return;
          setIsPreparingSend(true);
          await new Promise((resolve) => {
            timer = window.setTimeout(resolve, 620);
          });
          if (cancelled) return;
          setVisibleMessages(index + 1);
          setComposerText("");
          setIsPreparingSend(false);
          setActiveKey(null);
          await new Promise((resolve) => {
            timer = window.setTimeout(resolve, 560);
          });
        } else {
          await new Promise((resolve) => {
            timer = window.setTimeout(resolve, 860);
          });
          if (cancelled) return;
          setIsTyping(true);
          await new Promise((resolve) => {
            timer = window.setTimeout(resolve, 1800);
          });
          if (cancelled) return;
          setIsTyping(false);
          setVisibleMessages(index + 1);
          await new Promise((resolve) => {
            timer = window.setTimeout(resolve, 1100);
          });
        }
      }

      await new Promise((resolve) => {
        timer = window.setTimeout(resolve, 3600);
      });
      if (cancelled) return;
      setVisibleMessages(0);
      setComposerText("");
      setIsTyping(false);
      setIsPreparingSend(false);
      setActiveKey(null);
      timer = window.setTimeout(play, 1300);
    };

    void play();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [isInView, messages]);

  useEffect(() => {
    if (!isInView) return;
    const interval = window.setInterval(() => {
      setCursorVisible((current) => !current);
    }, 480);
    return () => window.clearInterval(interval);
  }, [isInView]);

  useEffect(() => {
    if (!activeKey) return;
    const timeout = window.setTimeout(() => {
      setActiveKey(null);
    }, 120);
    return () => window.clearTimeout(timeout);
  }, [activeKey]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (messagesRef.current) {
        messagesRef.current.scrollTo({
          top: messagesRef.current.scrollHeight,
          behavior: "smooth",
        });
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [visibleMessages, isTyping]);

  return (
    <IPhoneMockup
      id="phone-demo"
      className="mx-auto max-w-full shrink-0"
      contentClassName="h-[646px] w-[296px] max-w-full sm:h-[722px] sm:w-[332px] lg:h-[756px] lg:w-[346px]"
      appearance={phoneAppearance}
    >
      <div
        ref={phoneRef}
        className="relative flex h-full flex-col overflow-hidden rounded-[2.85rem]"
      >
        <div className="absolute inset-0" style={{ background: uiTheme.screenBackground }} />
        <PhoneTopFrost appearance={phoneAppearance} />
        <PhoneFloatingChrome
          title={t("phone.title")}
          subtitle={t("phone.subtitle")}
          appearance={phoneAppearance}
        />

        <div
          ref={messagesRef}
          className="message-scrollbar relative z-10 min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-[5.9rem]"
        >
          <div className="flex min-h-full flex-col justify-end gap-2.5">
            {messages.slice(0, visibleMessages).map((message, index) => {
              const isClient = message.sender === "client";
              const isLatestVisibleMessage =
                index === messages.slice(0, visibleMessages).length - 1;
              const justifyClass = isClient
                ? isRtl
                  ? "justify-start"
                  : "justify-end"
                : isRtl
                  ? "justify-end"
                  : "justify-start";

              return (
                <motion.div
                  key={`${message.sender}-${index}`}
                  initial={{ opacity: 0, y: 16, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
                  className={`flex ${justifyClass}`}
                  style={{
                    transformOrigin: isClient
                      ? isRtl
                        ? "left bottom"
                        : "right bottom"
                      : isRtl
                        ? "right bottom"
                        : "left bottom",
                  }}
                >
                  <div
                    className={`flex max-w-[82%] flex-col ${isClient ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`rounded-[1.15rem] px-3.5 py-2 text-[12px] leading-[1.24] sm:text-[15px] ${
                        isClient
                          ? "rounded-br-[0.4rem] text-white"
                          : "rounded-bl-[0.4rem] border"
                      }`}
                      style={{
                        background: isClient
                          ? phoneTheme.sentBubble.background
                          : phoneTheme.receivedBubble.background,
                        borderColor: isClient
                          ? "transparent"
                          : phoneTheme.receivedBubble.borderColor,
                        color: isClient
                          ? phoneTheme.sentBubble.color
                          : phoneTheme.receivedBubble.color,
                      }}
                    >
                      <p className="whitespace-pre-wrap break-words text-start">
                        {message.text}
                      </p>
                    </div>
                    {isClient && isLatestVisibleMessage ? (
                      <div
                        className="mt-1 px-1 text-[10px] sm:text-[11px]"
                        style={{ color: uiTheme.deliveredColor }}
                      >
                        {t("phone.delivered")}
                      </div>
                    ) : null}
                  </div>
                </motion.div>
              );
            })}

            {isTyping ? (
              <div className={`flex ${isRtl ? "justify-end" : "justify-start"}`}>
                <div
                  className="rounded-[1.1rem] rounded-bl-[0.38rem] border px-3 py-2"
                  style={{
                    background: phoneTheme.typingBubble.background,
                    borderColor: phoneTheme.typingBubble.borderColor,
                  }}
                >
                  <div className="flex items-center gap-1">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="h-2 w-2 animate-bounce rounded-full"
                        style={{
                          background: phoneTheme.typingDot,
                          animationDelay: `${dot * 120}ms`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="relative z-10 border-t border-black/5 px-3 pb-0 pt-3 sm:px-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={t("phone.actions.add")}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${uiTheme.composerPlusClass}`}
            >
              <Plus className="h-4 w-4" />
            </button>

            <div
              className={`flex min-h-[54px] flex-1 items-center rounded-[1.15rem] border px-3 ${uiTheme.composerShellClass}`}
            >
              <div className="min-w-0 flex-1">
                <div
                  className="border-b pb-1 text-[11px]"
                  style={{
                    borderColor: uiTheme.composerLabelBorder,
                    color: uiTheme.composerLabelColor,
                  }}
                >
                  {t("phone.subject")}
                </div>
                <div
                  className="flex min-h-[24px] items-start py-0.5 text-[15px]"
                  style={{ color: uiTheme.composerTextColor }}
                >
                  {composerText ? (
                    <span className="max-w-full whitespace-pre-wrap break-words">
                      {composerText}
                    </span>
                  ) : (
                    <span
                      className="whitespace-pre-wrap break-words"
                      style={{ color: uiTheme.composerPlaceholderColor }}
                    >
                      {t("phone.input")}
                    </span>
                  )}
                  {!isPreparingSend ? (
                    <span
                      className="ms-1 inline-block h-[1em] w-px"
                      style={{
                        opacity: cursorVisible ? 1 : 0,
                        background: uiTheme.composerCursorColor,
                      }}
                    />
                  ) : null}
                </div>
              </div>
              <Mic className="ms-3 h-4 w-4 shrink-0" style={{ color: uiTheme.composerIconColor }} />
            </div>

            <button
              type="button"
              aria-label={t("phone.actions.send")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#38c959] text-white shadow-[0_10px_22px_rgba(56,201,89,0.35)] transition-transform duration-200 hover:scale-[1.04]"
            >
              <motion.span
                animate={isPreparingSend ? { y: [-1, -8], opacity: [1, 0.2] } : { y: 0, opacity: 1 }}
                transition={{ duration: 0.34, ease: "easeOut" }}
                className="inline-flex"
              >
                <ArrowUp className="h-4 w-4" />
              </motion.span>
            </button>
          </div>
        </div>

        <div className="relative z-10 bg-transparent pb-0.5">
          <AnimatedPhoneKeyboard
            activeKey={activeKey}
            appearance={phoneAppearance}
            locale={locale}
          />
        </div>
      </div>
    </IPhoneMockup>
  );
}
