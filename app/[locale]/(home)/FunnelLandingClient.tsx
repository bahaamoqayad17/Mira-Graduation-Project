"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import {
  ArrowUp,
  CheckCircle2,
  Clock,
  Handshake,
  MessageCircle,
  Plus,
  Scissors,
  Mic,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import CostPerGuestSection from "@/components/landing/CostPerGuestSection";
import IPhoneMockup from "@/components/landing/IPhoneMockup";
import { IPHONE_MESSAGE_THEMES } from "@/components/landing/iphoneMessageTheme";
import ExpandableCtas from "@/components/landing/funnel/ExpandableCtas";
import LandingEnding from "@/components/landing/funnel/LandingEnding";
import PhoneDemo from "@/components/landing/funnel/PhoneDemo";
import RevenueFocusCard from "@/components/landing/funnel/RevenueFocusCard";
import StatCarousel from "@/components/landing/funnel/StatCarousel";
import StoryTypingTransition from "@/components/landing/funnel/StoryTypingTransition";
import TextMiraModal from "@/components/landing/funnel/TextMiraModal";
import {
  AnimatedPhoneKeyboard,
  PHONE_UI_THEMES,
  PhoneFloatingChrome,
  PhoneTopFrost,
  fadeInUp,
  fillTemplate,
  getPhoneAppearance,
  getPressedKeyId,
} from "@/components/landing/funnel/shared";
import type {
  CarouselStat,
  StorySection,
  StoryTransition,
} from "@/components/landing/funnel/types";
import { useTheme } from "@/hooks/use-theme";

function BusyBarberBookingDemo({ section }: { section: StorySection }) {
  const locale = useLocale();
  const isRtl = locale === "ar";
  const t = useTranslations("FunnelLanding");
  const { theme } = useTheme();
  const phoneAppearance = getPhoneAppearance(theme);
  const phoneTheme = IPHONE_MESSAGE_THEMES[phoneAppearance];
  const uiTheme = PHONE_UI_THEMES[phoneAppearance];
  const phoneScrollRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const phoneCardRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, {
    once: false,
    amount: 0.34,
    margin: "-8% 0px -8% 0px",
  });
  const isPhoneInView = useInView(phoneCardRef, {
    once: false,
    amount: 0.2,
    margin: "-6% 0px -6% 0px",
  });
  const busyDemo = section.busyDemo;
  const [visibleMessageCount, setVisibleMessageCount] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [composerText, setComposerText] = useState("");
  const [cursorVisible, setCursorVisible] = useState(true);
  const [isPreparingSend, setIsPreparingSend] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const isAnimationActive = isPhoneInView || isInView;

  useEffect(() => {
    if (!isAnimationActive) {
      setVisibleMessageCount(0);
      setIsTyping(false);
      setComposerText("");
      setIsPreparingSend(false);
      setActiveKey(null);
      return;
    }
    if (!busyDemo || busyDemo.messages.length === 0) return;

    let cancelled = false;
    let timer: number | undefined;

    const play = async () => {
      for (let index = 0; index < busyDemo.messages.length; index += 1) {
        if (cancelled) return;
        const nextMessage = busyDemo.messages[index];

        if (nextMessage.sender === "client") {
          setComposerText("");
          await new Promise<void>((resolve) => {
            let charIndex = 0;
            const normalized = nextMessage.text.replace(/\n/g, " ");

            const typeNext = () => {
              if (cancelled) {
                resolve();
                return;
              }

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
          setVisibleMessageCount(index + 1);
          setComposerText("");
          setIsPreparingSend(false);
          setActiveKey(null);
          await new Promise((resolve) => {
            timer = window.setTimeout(resolve, 560);
          });
          continue;
        }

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
        setVisibleMessageCount(index + 1);
        await new Promise((resolve) => {
          timer = window.setTimeout(resolve, 1100);
        });
      }

      await new Promise((resolve) => {
        timer = window.setTimeout(resolve, 3600);
      });
      if (cancelled) return;
      setVisibleMessageCount(0);
      setComposerText("");
      setIsTyping(false);
      setIsPreparingSend(false);
      setActiveKey(null);
      timer = window.setTimeout(play, 1300);
    };

    play();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [busyDemo, isAnimationActive]);

  useEffect(() => {
    if (!isAnimationActive) return;
    const interval = window.setInterval(() => {
      setCursorVisible((current) => !current);
    }, 480);

    return () => window.clearInterval(interval);
  }, [isAnimationActive]);

  useEffect(() => {
    if (!activeKey) return;
    const timeout = window.setTimeout(() => {
      setActiveKey(null);
    }, 120);
    return () => window.clearTimeout(timeout);
  }, [activeKey]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (phoneScrollRef.current) {
        phoneScrollRef.current.scrollTo({
          top: phoneScrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [visibleMessageCount, isTyping]);

  if (!busyDemo) return null;

  const currentSceneIndex = Math.min(
    busyDemo.scenes.length - 1,
    Math.floor(
      (visibleMessageCount * busyDemo.scenes.length) /
        (busyDemo.messages.length + 1),
    ),
  );
  const visibleMessages = busyDemo.messages.slice(
    0,
    Math.min(visibleMessageCount, busyDemo.messages.length),
  );
  const isConfirmed = visibleMessageCount >= busyDemo.messages.length;
  const sceneIcons = [Scissors, Handshake, UtensilsCrossed];

  return (
    <section
      ref={sectionRef}
      className="container mx-auto px-5 py-16 sm:px-6 sm:py-20"
    >
      <motion.div className="mx-auto max-w-6xl" {...fadeInUp}>
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.24em] text-primary">
          {section.eyebrow}
        </p>
        <h2 className="max-w-4xl text-3xl font-semibold leading-tight text-foreground sm:text-5xl">
          {section.title}
        </h2>
        <div className="mt-6 grid max-w-3xl gap-3 text-lg leading-relaxed text-muted-foreground sm:grid-cols-2">
          {section.body.map((line, index) => (
            <motion.p
              key={line}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              className="rounded-md border border-border/60 bg-card/45 px-4 py-3"
            >
              {line}
            </motion.p>
          ))}
        </div>
      </motion.div>

      <div className="mx-auto mt-12 grid max-w-6xl gap-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-stretch">
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.4 }}
          className="rounded-lg border border-border/70 bg-card/70 p-6 shadow-lg shadow-primary/5 backdrop-blur"
        >
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
            {busyDemo.activityLabel}
          </p>
          <div className="relative overflow-hidden rounded-lg border border-border/60 bg-background/70 p-6 min-h-[320px] sm:min-h-[360px]">
            <div className="absolute inset-x-6 top-6 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
            <div className="mt-6 flex h-full flex-col justify-between">
              <div className="space-y-4">
                {busyDemo.scenes.map((scene, index) => {
                  const Icon = sceneIcons[index] ?? MessageCircle;
                  const isActive = currentSceneIndex === index;

                  return (
                    <motion.div
                      key={scene.title}
                      animate={{
                        opacity: isActive ? 1 : 0.34,
                        scale: isActive ? 1 : 0.98,
                        y: isActive ? 0 : 4,
                      }}
                      transition={{ duration: 0.35 }}
                      className={`rounded-lg border px-4 py-4 ${
                        isActive
                          ? "border-primary/35 bg-primary/8 shadow-lg shadow-primary/10"
                          : "border-border/50 bg-card/50"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                            isActive
                              ? "bg-primary/15 text-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-base font-medium text-foreground">
                            {scene.title}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                            {scene.subtitle}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-primary" />
                <span>{busyDemo.liveLabel}</span>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          ref={phoneCardRef}
          initial={{ opacity: 0, x: 12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.4 }}
          className="rounded-lg border border-border/70 bg-card/70 p-6 shadow-lg shadow-primary/5 backdrop-blur"
        >
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
            {busyDemo.phoneLabel}
          </p>
          <div className="flex justify-center">
            <IPhoneMockup
              className="mx-auto max-w-full"
              contentClassName="w-[296px] h-[646px] max-w-full sm:w-[332px] sm:h-[722px] lg:w-[346px] lg:h-[756px]"
              appearance={phoneAppearance}
            >
              <div className="relative flex h-full flex-col overflow-hidden rounded-[2.85rem]">
                <div
                  className="absolute inset-0"
                  style={{ background: uiTheme.screenBackground }}
                />
                <PhoneTopFrost appearance={phoneAppearance} />
                <PhoneFloatingChrome
                  title="MIRA"
                  subtitle={busyDemo.liveLabel}
                  appearance={phoneAppearance}
                />

                <div
                  ref={phoneScrollRef}
                  className="message-scrollbar relative z-10 min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-[5.9rem]"
                >
                  <div className="flex min-h-full flex-col justify-end gap-2.5">
                    {visibleMessages.map((message, index) => {
                      const isClient = message.sender === "client";
                      const isLatestVisibleMessage =
                        index === visibleMessages.length - 1;
                      const justifyClass = isClient
                        ? isRtl
                          ? "justify-start"
                          : "justify-end"
                        : isRtl
                          ? "justify-end"
                          : "justify-start";

                      return (
                        <motion.div
                          key={`${message.sender}-${index}-${message.text}`}
                          initial={{ opacity: 0, y: 16, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{
                            duration: 0.26,
                            ease: [0.2, 0.8, 0.2, 1],
                          }}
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
                            className={`max-w-[82%] ${isClient ? "items-end" : "items-start"} flex flex-col`}
                          >
                            <div
                              className={`rounded-[1.15rem] px-3.5 py-2 text-[15px] leading-[1.24] ${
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
                              <p className="whitespace-pre-line text-start">
                                {message.text}
                              </p>
                            </div>
                            {isClient && isLatestVisibleMessage ? (
                              <div
                                className="mt-1 pe-1 text-right text-[10px] leading-none"
                                style={{ color: uiTheme.deliveredColor }}
                              >
                                Delivered
                              </div>
                            ) : null}
                          </div>
                        </motion.div>
                      );
                    })}

                    {isTyping ? (
                      <motion.div
                        initial={{ opacity: 0, y: 14, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${isRtl ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className="rounded-[1.15rem] rounded-bl-[0.4rem] border px-3.5 py-2.5"
                          style={{
                            background: phoneTheme.typingBubble.background,
                            borderColor: phoneTheme.typingBubble.borderColor,
                          }}
                        >
                          <div className="flex gap-1">
                            {[0, 1, 2].map((dot) => (
                              <span
                                key={dot}
                                className="h-2 w-2 animate-bounce rounded-full"
                                style={{
                                  background: phoneTheme.typingDot,
                                  animationDelay: `${dot * 140}ms`,
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    ) : null}

                    {isConfirmed ? (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`rounded-2xl border px-4 py-4 ${uiTheme.confirmedCardClass}`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${uiTheme.confirmedIconClass}`}
                          >
                            <CheckCircle2 className="h-5 w-5" />
                          </span>
                          <div>
                            <p
                              className={`text-sm font-medium ${uiTheme.confirmedTitleClass}`}
                            >
                              {busyDemo.confirmedLabel}
                            </p>
                            <p
                              className={`mt-1 text-sm leading-relaxed ${uiTheme.confirmedMetaClass}`}
                            >
                              5:30 PM
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </div>
                </div>

                <div className="relative z-10 mt-auto shrink-0">
                  <div className="px-3 pb-2 pt-1.5">
                    <div className="flex items-end gap-2">
                      <span
                        className={`mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${uiTheme.composerPlusClass}`}
                      >
                        <Plus className="h-4 w-4" />
                      </span>
                      <div
                        className={`flex min-h-[52px] flex-1 flex-col justify-center rounded-[1.15rem] border px-3 py-2 backdrop-blur ${uiTheme.composerShellClass}`}
                      >
                        <span
                          className="border-b pb-1 text-[11px] leading-none"
                          style={{
                            borderColor: uiTheme.composerLabelBorder,
                            color: uiTheme.composerLabelColor,
                          }}
                        >
                          Subject
                        </span>
                        <div className="mt-1 flex min-h-[20px] items-center gap-2">
                          <span className="flex min-h-[20px] flex-1 items-center">
                            {composerText ? (
                              <>
                                <span
                                  className="self-center whitespace-normal break-words text-[14px] leading-5"
                                  style={{ color: uiTheme.composerTextColor }}
                                >
                                  {composerText}
                                </span>
                                <span
                                  className={`ms-0.5 inline-block h-4 w-px shrink-0 self-center transition-opacity ${
                                    cursorVisible ? "opacity-100" : "opacity-0"
                                  }`}
                                  style={{
                                    background: uiTheme.composerCursorColor,
                                  }}
                                />
                              </>
                            ) : (
                              <span
                                className="text-[14px]"
                                style={{
                                  color: uiTheme.composerPlaceholderColor,
                                }}
                              >
                                {t("phone.input")}
                              </span>
                            )}
                          </span>
                          <Mic
                            className="h-4 w-4 shrink-0"
                            style={{ color: uiTheme.composerIconColor }}
                          />
                        </div>
                      </div>
                      <span
                        className={`mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition-transform duration-300 ${
                          isPreparingSend ? "scale-110" : ""
                        }`}
                        style={{ background: phoneTheme.sendButton }}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </span>
                    </div>
                  </div>

                  <AnimatedPhoneKeyboard
                    activeKey={activeKey}
                    appearance={phoneAppearance}
                    locale={locale}
                  />
                </div>
              </div>
            </IPhoneMockup>
          </div>
        </motion.div>
      </div>

      <motion.div
        className="mx-auto mt-8 max-w-3xl text-center"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.35 }}
      >
        <p className="text-xl leading-relaxed text-foreground/90 sm:text-2xl">
          {busyDemo.supportingCopy}
        </p>
      </motion.div>

      <div className="mx-auto mt-20 max-w-3xl py-12">
        <StatCarousel stats={section.stats} />
      </div>
    </section>
  );
}

function WaitlistFlowDemo({ section }: { section: StorySection }) {
  const t = useTranslations("FunnelLanding");
  const waitlistShowcase = useMemo(() => {
    try {
      return t.raw("waitlistShowcase") as {
        demo?: StorySection["waitlistDemo"];
        mobile?: {
          steps: Array<{
            stepLabel: string;
            title: string;
            body: string;
            details: string[];
          }>;
          statuses: {
            live: string;
            started: string;
            active: string;
            queued: string;
          };
        };
        desktop?: {
          leftTitle: string;
          appointmentSlot: string;
          states: {
            reserved: string;
            filled: string;
            cancelled: string;
          };
          badges: {
            cancelled: string;
            confirmed: string;
            holding: string;
          };
          miniCards: Array<{
            subtitle: string;
          }>;
          rightTitle: string;
          notifyDescription: string;
          waitlistLabel: string;
          openingAvailable: string;
          acceptedByLabel: string;
          filledConfirmed: string;
          waitingForGuest: string;
          pendingDetails: string[];
          step2: string;
          step4: string;
        };
      };
    } catch {
      return null;
    }
  }, [t]);
  const demo = waitlistShowcase?.demo ??
    section.waitlistDemo ?? {
      intro: [] as string[],
      time: "",
      notifyLabel: "",
      acceptedBy: "",
      acceptedMessage: "",
      supportingCopy: [] as string[],
      interestedGuests: [] as string[],
    };
  const waitlistCopy = waitlistShowcase ?? {
    mobile: {
      steps: [],
      statuses: {
        live: "",
        started: "",
        active: "",
        queued: "",
      },
    },
    desktop: {
      leftTitle: "",
      appointmentSlot: "",
      states: {
        reserved: "",
        filled: "",
        cancelled: "",
      },
      badges: {
        cancelled: "",
        confirmed: "",
        holding: "",
      },
      miniCards: [],
      rightTitle: "",
      notifyDescription: "",
      waitlistLabel: "",
      openingAvailable: "",
      acceptedByLabel: "",
      filledConfirmed: "",
      waitingForGuest: "",
      pendingDetails: [],
      step2: "",
      step4: "",
    },
  };
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, {
    once: false,
    amount: 0.28,
    margin: "-8% 0px -8% 0px",
  });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isInView) {
      setStep(0);
      return;
    }

    const delays = [1650, 1850, 1800, 2900];
    const timeout = window.setTimeout(() => {
      setStep((current) => (current + 1) % 4);
    }, delays[step] ?? 950);

    return () => window.clearTimeout(timeout);
  }, [isInView, step]);

  const currentState =
    step === 0
      ? "cancelled"
      : step === 1
        ? "notify"
        : step === 2
          ? "accepted"
          : "filled";
  const mobileFlowSteps = [
    {
      stepLabel: waitlistCopy.mobile?.steps?.[0]?.stepLabel ?? "",
      title: fillTemplate(
        waitlistCopy.mobile?.steps?.[0]?.title ?? "",
        { time: demo.time },
      ),
      body:
        waitlistCopy.mobile?.steps?.[0]?.body ?? "",
      details:
        (waitlistCopy.mobile?.steps?.[0]?.details ?? []).map((detail) =>
          fillTemplate(detail, {
            time: demo.time,
            guestCount: demo.interestedGuests.length,
            acceptedName: demo.acceptedBy.split(" ")[0],
          }),
        ) || [],
      active: step >= 0,
      accentClass: "border-red-500/25 bg-red-500/10",
      pillClass: "bg-red-500/12 text-red-200",
      icon: <X className="h-4 w-4" />,
    },
    {
      stepLabel: waitlistCopy.mobile?.steps?.[1]?.stepLabel ?? "",
      title: waitlistCopy.mobile?.steps?.[1]?.title ?? demo.notifyLabel,
      body:
        waitlistCopy.mobile?.steps?.[1]?.body ??
        "Interested clients are notified right away so the opening does not sit empty.",
      details:
        (waitlistCopy.mobile?.steps?.[1]?.details ?? []).map((detail) =>
          fillTemplate(detail, {
            time: demo.time,
            guestCount: demo.interestedGuests.length,
            acceptedName: demo.acceptedBy.split(" ")[0],
          }),
        ) || [],
      active: step >= 1,
      accentClass: "border-primary/25 bg-primary/8",
      pillClass: "bg-primary/10 text-primary",
      icon: <MessageCircle className="h-4 w-4" />,
    },
    {
      stepLabel: waitlistCopy.mobile?.steps?.[2]?.stepLabel ?? "",
      title: waitlistCopy.mobile?.steps?.[2]?.title ?? demo.acceptedBy,
      body: waitlistCopy.mobile?.steps?.[2]?.body ?? demo.acceptedMessage,
      details:
        (waitlistCopy.mobile?.steps?.[2]?.details ?? []).map((detail) =>
          fillTemplate(detail, {
            time: demo.time,
            guestCount: demo.interestedGuests.length,
            acceptedName: demo.acceptedBy.split(" ")[0],
          }),
        ) || [],
      active: step >= 2,
      accentClass: "border-emerald-400/25 bg-emerald-500/10",
      pillClass: "bg-emerald-500/12 text-emerald-200",
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
    {
      stepLabel: waitlistCopy.mobile?.steps?.[3]?.stepLabel ?? "",
      title: fillTemplate(
        waitlistCopy.mobile?.steps?.[3]?.title ?? "{time} Filled",
        { time: demo.time },
      ),
      body:
        currentState === "filled"
          ? fillTemplate(
              waitlistCopy.mobile?.steps?.[3]?.body ??
                "{acceptedName} confirms the opening and the chair is protected.",
              { acceptedName: demo.acceptedBy.split(" ")[0] },
            )
          : waitlistCopy.desktop?.waitingForGuest ??
            "Waiting for a guest to claim the opening.",
      details:
        currentState === "filled"
          ? (waitlistCopy.mobile?.steps?.[3]?.details ?? []).map((detail) =>
              fillTemplate(detail, {
                time: demo.time,
                acceptedName: demo.acceptedBy.split(" ")[0],
              }),
            )
          : waitlistCopy.desktop?.pendingDetails ?? [
              "The spot stays visible to the waitlist",
              "Next reply can still secure the chair",
            ],
      active: step >= 3,
      accentClass: "border-emerald-400/25 bg-emerald-500/10",
      pillClass: "bg-emerald-500/12 text-emerald-200",
      icon: <Clock className="h-4 w-4" />,
    },
  ] as const;

  return (
    <section
      ref={sectionRef}
      className="container mx-auto px-5 py-16 sm:px-6 sm:py-22"
    >
      <motion.div className="mx-auto max-w-5xl" {...fadeInUp}>
        <div className="max-w-3xl">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.24em] text-primary">
            {section.eyebrow}
          </p>
          <h2 className="max-w-4xl text-3xl font-semibold leading-tight text-foreground sm:text-5xl">
            {section.title}
          </h2>
          <div className="mt-6 max-w-2xl space-y-2 text-lg leading-relaxed text-muted-foreground">
            {demo.intro.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="mx-auto mt-10 max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.4 }}
          className="rounded-lg border border-border/70 bg-card/75 p-5 shadow-xl shadow-primary/5 backdrop-blur sm:p-6"
        >
          <div className="space-y-4 lg:hidden">
            {mobileFlowSteps.map((item, index) => (
              <motion.div
                key={item.stepLabel}
                initial={false}
                animate={{
                  opacity: item.active ? 1 : 0.38,
                  y: item.active ? 0 : 8,
                  scale: item.active ? 1 : 0.985,
                }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="relative"
              >
                {index < mobileFlowSteps.length - 1 ? (
                  <div className="pointer-events-none absolute left-[1.05rem] top-12 h-[calc(100%+0.9rem)] w-px bg-gradient-to-b from-primary/30 via-border/70 to-transparent" />
                ) : null}

                <div
                  className={`rounded-xl border px-4 py-4 ${
                    item.active
                      ? item.accentClass
                      : "border-border/60 bg-background/70"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`relative z-10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        item.active
                          ? item.pillClass
                          : "bg-card text-muted-foreground"
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium uppercase tracking-[0.16em] text-muted-foreground">
                          {item.stepLabel}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.14em] ${
                            item.active
                              ? item.pillClass
                              : "bg-card text-muted-foreground"
                          }`}
                        >
                          {index === 0
                            ? currentState === "cancelled"
                              ? waitlistCopy.mobile?.statuses?.live ?? "Live"
                              : waitlistCopy.mobile?.statuses?.started ??
                                "Started"
                            : item.active
                              ? waitlistCopy.mobile?.statuses?.active ??
                                "Active"
                              : waitlistCopy.mobile?.statuses?.queued ??
                                "Queued"}
                        </span>
                      </div>
                      <p className="mt-2 text-lg font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {item.body}
                      </p>
                      <div className="mt-3 space-y-2">
                        {item.details.map((detail) => (
                          <div
                            key={detail}
                            className="flex items-start gap-2 rounded-lg border border-border/50 bg-background/55 px-3 py-2"
                          >
                            <span
                              className={`mt-[0.35rem] h-1.5 w-1.5 shrink-0 rounded-full ${
                                item.active ? "bg-primary" : "bg-border"
                              }`}
                            />
                            <span className="text-xs leading-relaxed text-muted-foreground">
                              {detail}
                            </span>
                          </div>
                        ))}
                      </div>

                      {index === 1 ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {demo.interestedGuests.map((name, guestIndex) => (
                            <span
                              key={name}
                              className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                                step >= 2 && guestIndex === 0
                                  ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
                                  : "border-border/60 bg-card/55 text-foreground"
                              }`}
                            >
                              {name}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="hidden gap-5 lg:grid lg:grid-cols-[0.92fr_1.08fr]">
            <div className="rounded-lg border border-border/60 bg-background/75 p-4 sm:p-5">
              <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                {waitlistCopy.desktop?.leftTitle ?? ""}
              </p>
              <div className="space-y-3">
                <motion.div
                  initial={false}
                  animate={{
                    borderColor:
                      currentState === "cancelled"
                        ? "rgba(239,68,68,0.35)"
                        : currentState === "filled"
                          ? "rgba(52,211,153,0.35)"
                          : "rgba(56,189,248,0.25)",
                    backgroundColor:
                      currentState === "cancelled"
                        ? "rgba(127,29,29,0.15)"
                        : currentState === "filled"
                          ? "rgba(6,95,70,0.16)"
                          : "rgba(15,23,42,0.45)",
                  }}
                  transition={{ duration: 0.35 }}
                  className="rounded-lg border p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                        {waitlistCopy.desktop?.appointmentSlot ??
                          "Appointment slot"}
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-foreground">
                        {demo.time}
                      </p>
                    </div>
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-full ${
                        currentState === "cancelled"
                          ? "bg-red-500/12 text-red-300"
                          : currentState === "filled"
                            ? "bg-emerald-500/12 text-emerald-300"
                            : "bg-primary/10 text-primary"
                      }`}
                    >
                      {currentState === "cancelled" ? (
                        <X className="h-5 w-5" />
                      ) : currentState === "filled" ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Clock className="h-5 w-5" />
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p
                      className={`text-base font-medium ${
                        currentState === "cancelled"
                          ? "text-red-200"
                          : currentState === "filled"
                            ? "text-emerald-200"
                            : "text-foreground"
                      }`}
                    >
                      {currentState === "cancelled"
                        ? fillTemplate(
                            waitlistCopy.desktop?.states?.cancelled ??
                              "{time} Cancelled",
                            { time: demo.time },
                          )
                        : currentState === "filled"
                          ? fillTemplate(
                              waitlistCopy.desktop?.states?.filled ??
                                "{time} Filled",
                              { time: demo.time },
                            )
                          : fillTemplate(
                              waitlistCopy.desktop?.states?.reserved ??
                                "{time} Reserved",
                              { time: demo.time },
                            )}
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.16em] ${
                        currentState === "cancelled"
                          ? "bg-red-500/12 text-red-200"
                          : currentState === "filled"
                            ? "bg-emerald-500/12 text-emerald-200"
                            : "bg-primary/10 text-primary"
                      }`}
                    >
                      {currentState === "cancelled"
                        ? waitlistCopy.desktop?.badges?.cancelled ??
                          "Cancelled"
                        : currentState === "filled"
                          ? waitlistCopy.desktop?.badges?.confirmed ??
                            "Confirmed"
                          : waitlistCopy.desktop?.badges?.holding ?? "Holding"}
                    </span>
                  </div>
                </motion.div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      title: `${demo.time} Cancelled`,
                      subtitle:
                        waitlistCopy.desktop?.miniCards?.[0]?.subtitle ??
                        "Open chair detected",
                      active: step >= 0,
                    },
                    {
                      title: demo.notifyLabel,
                      subtitle:
                        waitlistCopy.desktop?.miniCards?.[1]?.subtitle ??
                        "Messages sent instantly",
                      active: step >= 1,
                    },
                    {
                      title: demo.acceptedBy,
                      subtitle:
                        waitlistCopy.desktop?.miniCards?.[2]?.subtitle ??
                        "Opening protected",
                      active: step >= 2,
                    },
                  ].map((item) => (
                    <motion.div
                      key={item.title}
                      initial={false}
                      animate={{
                        opacity: item.active ? 1 : 0.42,
                        scale: item.active ? 1 : 0.98,
                      }}
                      transition={{ duration: 0.25 }}
                      className={`rounded-lg border px-3 py-3 ${
                        item.active
                          ? "border-primary/30 bg-primary/6"
                          : "border-border/50 bg-card/45"
                      }`}
                    >
                      <p className="text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {item.subtitle}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border/60 bg-background/75 p-4 sm:p-5">
              <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                {waitlistCopy.desktop?.rightTitle ?? ""}
              </p>
              <div className="space-y-4">
                <motion.div
                  initial={false}
                  animate={{ opacity: step >= 1 ? 1 : 0.5 }}
                  className="rounded-lg border border-border/50 bg-card/50 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {demo.notifyLabel}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {waitlistCopy.desktop?.notifyDescription ??
                          "Interested clients get the opening in seconds."}
                      </p>
                    </div>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
                      {waitlistCopy.desktop?.step2 ?? ""}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-3">
                    {demo.interestedGuests.map((name, index) => (
                      <motion.div
                        key={name}
                        initial={false}
                        animate={{
                          opacity: step >= 1 ? 1 : 0,
                          y: step >= 1 ? 0 : 10,
                          scale: step >= 2 && index === 0 ? 1.02 : 1,
                        }}
                        transition={{
                          duration: 0.28,
                          delay: step >= 1 ? index * 0.12 : 0,
                        }}
                        className={`rounded-2xl border px-3 py-3 text-sm ${
                          step >= 2 && index === 0
                            ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
                            : "border-border/60 bg-card/55 text-foreground"
                        }`}
                      >
                        <p className="text-[11px] font-medium uppercase tracking-[0.16em] opacity-60">
                          {waitlistCopy.desktop?.waitlistLabel ?? "Waitlist"}
                        </p>
                        <p className="mt-2 font-medium">{name}</p>
                        <p className="mt-1 text-xs leading-relaxed opacity-75">
                          {fillTemplate(
                            waitlistCopy.desktop?.openingAvailable ??
                              "{time} opening available",
                            { time: demo.time },
                          )}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>

                <motion.div
                  initial={false}
                  animate={{
                    opacity: step >= 2 ? 1 : 0.28,
                    y: step >= 2 ? 0 : 10,
                  }}
                  transition={{ duration: 0.28 }}
                  className="flex justify-start"
                >
                  <div className="max-w-[320px] rounded-2xl rounded-bl-md border border-emerald-400/25 bg-emerald-500/10 px-4 py-3">
                    <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.14em] text-emerald-200/80">
                      {fillTemplate(
                        waitlistCopy.desktop?.acceptedByLabel ??
                          "{acceptedName}",
                        { acceptedName: demo.acceptedBy.split(" ")[0] },
                      )}
                    </p>
                    <p className="text-sm leading-relaxed text-emerald-50">
                      {demo.acceptedMessage}
                    </p>
                  </div>
                </motion.div>

                <motion.div
                  initial={false}
                  animate={{
                    opacity: step >= 3 ? 1 : 0.35,
                    borderColor:
                      step >= 3
                        ? "rgba(52,211,153,0.3)"
                        : "rgba(255,255,255,0.08)",
                  }}
                  transition={{ duration: 0.3 }}
                  className="rounded-lg border bg-card/50 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {demo.time} Filled
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {currentState === "filled"
                          ? fillTemplate(
                              waitlistCopy.desktop?.filledConfirmed ??
                                "{acceptedName} is confirmed and the chair is protected.",
                              {
                                acceptedName: demo.acceptedBy.split(" ")[0],
                              },
                            )
                          : waitlistCopy.desktop?.waitingForGuest ??
                            "Waiting for a guest to claim the opening."}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-200">
                      {waitlistCopy.desktop?.step4 ?? ""}
                    </span>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="mx-auto mt-8 max-w-3xl space-y-2 text-center"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.35 }}
        >
          {demo.supportingCopy.map((line) => (
            <p
              key={line}
              className="text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              {line}
            </p>
          ))}
        </motion.div>

        <div className="mx-auto mt-20 max-w-3xl py-12">
          <StatCarousel stats={section.stats} />
        </div>
      </div>
    </section>
  );
}

export default function FunnelLandingClient() {
  const t = useTranslations("FunnelLanding");

  const getRawOrFallback = <T,>(path: string, fallback: T) => {
    try {
      return t.raw(path) as T;
    } catch {
      return fallback;
    }
  };

  const heroStats = getRawOrFallback<CarouselStat[]>("hero.stats", []);
  const storySections = getRawOrFallback<StorySection[]>("story.sections", []);
  const storyTransitions = getRawOrFallback<StoryTransition[]>(
    "story.transitions",
    [],
  );
  const [isTextMiraOpen, setIsTextMiraOpen] = useState(false);

  return (
    <div className="relative overflow-hidden bg-background">
      <TextMiraModal open={isTextMiraOpen} onOpenChange={setIsTextMiraOpen} />
      <div className="absolute inset-0 bg-gradient-radial opacity-60" />
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(var(--foreground) / 0.45) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground) / 0.45) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <section className="relative min-h-screen px-5 pb-16 pt-24 sm:px-6 sm:pb-20 sm:pt-28">
        <div className="container mx-auto flex min-h-[calc(100vh-7rem)] flex-col items-center justify-center gap-8 sm:gap-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="mx-auto max-w-4xl text-center"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur">
              <MessageCircle className="h-3.5 w-3.5 text-primary" />
              {t("hero.badge")}
            </div>
            <h1 className="mx-auto max-w-3xl text-5xl font-semibold leading-[0.95] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              {t("hero.title")}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {t("hero.subtitle")}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="mx-auto flex w-full justify-center overflow-visible"
          >
            <div className="-translate-x-0 sm:translate-x-0">
              <PhoneDemo />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="mx-auto flex w-full max-w-4xl flex-col items-center"
          >
            <div className="w-full max-w-3xl">
              <ExpandableCtas onTextMiraClick={() => setIsTextMiraOpen(true)} />
            </div>
            <div className="mt-16 w-full max-w-2xl sm:mt-20">
              <StatCarousel
                stats={heroStats}
                label={t("hero.statLabel")}
                centered
              />
            </div>
          </motion.div>
        </div>
      </section>

      <main className="relative">
        <motion.section
          className="container mx-auto px-5 py-14 text-center sm:px-6 sm:py-18"
          {...fadeInUp}
        >
          <p className="mx-auto max-w-3xl text-3xl font-medium leading-tight text-foreground sm:text-4xl">
            {t("transition.attention")}
          </p>
        </motion.section>

        {storySections.map((section, index) => {
          const transition = storyTransitions[index];

          if (index === 0 && section.revenueCard && section.conclusion) {
            return (
              <div key={section.title}>
                <section className="container mx-auto px-5 py-16 sm:px-6 sm:py-24">
                  <motion.div className="mx-auto max-w-4xl" {...fadeInUp}>
                    <p className="mb-4 text-xs font-medium uppercase tracking-[0.24em] text-primary">
                      {section.eyebrow}
                    </p>
                    <h2 className="max-w-3xl text-3xl font-semibold leading-tight text-foreground sm:text-5xl">
                      {section.title}
                    </h2>
                    <div className="mt-6 max-w-3xl space-y-4 text-lg leading-relaxed text-muted-foreground">
                      {section.body.slice(0, 1).map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </div>
                  </motion.div>

                  <div className="mx-auto mt-12 max-w-3xl">
                    <RevenueFocusCard
                      title={section.revenueCard.title}
                      rows={section.revenueCard.rows}
                    />
                  </div>

                  <motion.div
                    className="mx-auto mt-10 max-w-3xl space-y-3 text-center"
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  >
                    {section.conclusion.map((line) => (
                      <p
                        key={line}
                        className="text-xl leading-relaxed text-foreground/90 sm:text-2xl"
                      >
                        {line}
                      </p>
                    ))}
                  </motion.div>

                  <div className="mx-auto mt-20 max-w-3xl py-12 sm:py-16">
                    <StatCarousel stats={section.stats} />
                  </div>
                </section>
                {transition ? (
                  <StoryTypingTransition sentences={transition.sentences} />
                ) : null}
              </div>
            );
          }

          if (index === 2 && section.busyDemo) {
            return (
              <div key={section.title}>
                <BusyBarberBookingDemo section={section} />
                {transition ? (
                  <StoryTypingTransition sentences={transition.sentences} />
                ) : null}
              </div>
            );
          }

          if (index === 1) {
            return (
              <div key={section.title}>
                <WaitlistFlowDemo section={section} />
                {transition ? (
                  <StoryTypingTransition sentences={transition.sentences} />
                ) : null}
              </div>
            );
          }

          return (
            <div key={section.title}>
              <motion.section
                className="container mx-auto grid gap-8 px-5 py-14 sm:gap-10 sm:px-6 sm:py-20 lg:grid-cols-[0.95fr_1.05fr] lg:items-center"
                {...fadeInUp}
              >
                <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                  <p className="mb-4 text-xs font-medium uppercase tracking-[0.24em] text-primary">
                    {section.eyebrow}
                  </p>
                  <h2 className="text-3xl font-semibold leading-tight text-foreground sm:text-5xl">
                    {section.title}
                  </h2>
                  <div className="mt-6 space-y-4 text-lg leading-relaxed text-muted-foreground">
                    {section.body.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </div>
                <div className={index % 2 === 1 ? "lg:order-1" : ""}>
                  <StatCarousel stats={section.stats} label={section.eyebrow} />
                </div>
              </motion.section>
              {transition ? (
                <StoryTypingTransition sentences={transition.sentences} />
              ) : null}
            </div>
          );
        })}

        <CostPerGuestSection />
        <LandingEnding />
      </main>
    </div>
  );
}
