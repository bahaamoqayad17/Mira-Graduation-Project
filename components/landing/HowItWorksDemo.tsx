"use client";

import {
  useEffect,
  useMemo,
  useRef,
  type ComponentType,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  MessageSquare,
  Calendar,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  LayoutDashboard,
  Send,
} from "lucide-react";
import IPhoneMockup from "./IPhoneMockup";
import { IPHONE_MESSAGE_THEME } from "./iphoneMessageTheme";
import Logo from "@/components/Logo";
import {
  useScriptedConversationLoop,
  type ScriptedConversationItem,
} from "./use-scripted-conversation-loop";

type TypingSide = "customer" | "ai";

interface DemoStep {
  id: number;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  customerMessage?: string;
  aiResponse?: string;
}

type DemoMessage = {
  id: number;
  kind: "customer" | "ai";
  text: string;
};

type DemoConversationItem = ScriptedConversationItem<TypingSide> & {
  id: number;
  stepIndex: number;
};

const DEMO_TIMING = {
  loopStartDelay: 1500,
  customerTyping: 650,
  customerHold: 950,
  aiTyping: 850,
  aiHold: 1500,
  betweenSteps: 700,
  loopEndDelay: 3200,
} as const;

const getMessageAlignment = (side: TypingSide, isRtl: boolean) =>
  side === "customer"
    ? isRtl
      ? "justify-start"
      : "justify-end"
    : isRtl
      ? "justify-end"
      : "justify-start";

const TypingIndicator = ({
  type,
  isRtl,
}: {
  type: TypingSide;
  isRtl: boolean;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -8 }}
    className={`flex ${getMessageAlignment(type, isRtl)}`}
  >
    <div
      className={`rounded-2xl px-4 py-3 ${
        type === "customer"
          ? "rounded-br-md text-white"
          : "rounded-bl-md border text-white"
      }`}
      style={{
        background:
          type === "customer"
            ? IPHONE_MESSAGE_THEME.sentBubble.background
            : IPHONE_MESSAGE_THEME.typingBubble.background,
        borderColor:
          type === "customer"
            ? "transparent"
            : IPHONE_MESSAGE_THEME.typingBubble.borderColor,
      }}
    >
      <div className="flex gap-1">
        {[0, 0.15, 0.3].map((delay, i) => (
          <motion.span
            key={i}
            className="h-2 w-2 rounded-full"
            style={{
              background:
                type === "customer" ? "rgba(255,255,255,0.7)" : IPHONE_MESSAGE_THEME.typingDot,
            }}
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 0.6, repeat: Infinity, delay }}
          />
        ))}
      </div>
    </div>
  </motion.div>
);

export default function HowItWorksDemo() {
  const locale = useLocale();
  const t = useTranslations("HomePage");
  const isRtl = locale === "ar";
  const demoSteps = useMemo<DemoStep[]>(
    () => [
      {
        id: 1,
        title: t("howItWorks.steps.guestTexts.title"),
        icon: MessageSquare,
        customerMessage: t("howItWorks.steps.guestTexts.customerMessage"),
        description: t("howItWorks.steps.guestTexts.description"),
      },
      {
        id: 2,
        title: t("howItWorks.steps.understands.title"),
        icon: Sparkles,
        aiResponse: t("howItWorks.steps.understands.aiResponse"),
        description: t("howItWorks.steps.understands.description"),
      },
      {
        id: 3,
        title: t("howItWorks.steps.secured.title"),
        icon: Calendar,
        customerMessage: t("howItWorks.steps.secured.customerMessage"),
        aiResponse: t("howItWorks.steps.secured.aiResponse"),
        description: t("howItWorks.steps.secured.description"),
      },
      {
        id: 4,
        title: t("howItWorks.steps.automatic.title"),
        icon: RotateCcw,
        description: t("howItWorks.steps.automatic.description"),
      },
      {
        id: 5,
        title: t("howItWorks.steps.control.title"),
        icon: LayoutDashboard,
        description: t("howItWorks.steps.control.description"),
      },
    ],
    [t],
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const conversationItems = useMemo<DemoConversationItem[]>(() => {
    let id = 0;

    return demoSteps.flatMap((step, stepIndex) => {
      const items: DemoConversationItem[] = [];

      if (step.customerMessage) {
        id += 1;
        items.push({
          id,
          kind: "customer",
          text: step.customerMessage,
          stepIndex,
          typingMs: DEMO_TIMING.customerTyping,
          holdMs: DEMO_TIMING.customerHold,
        });
      }

      if (step.aiResponse) {
        id += 1;
        items.push({
          id,
          kind: "ai",
          text: step.aiResponse,
          stepIndex,
          typingMs: DEMO_TIMING.aiTyping,
          holdMs: DEMO_TIMING.aiHold,
        });
      }

      return items;
    });
  }, [demoSteps]);
  const {
    activeStep: currentStep,
    typingKind: typingSide,
    visibleCount,
  } = useScriptedConversationLoop<TypingSide>({
    items: conversationItems,
    startDelay: DEMO_TIMING.loopStartDelay,
    loopPause: DEMO_TIMING.loopEndDelay,
    getTypingDuration: (item) => item.typingMs ?? 0,
    getHoldDuration: (item, index) =>
      index < conversationItems.length - 1
        ? (item.holdMs ?? 0) + DEMO_TIMING.betweenSteps
        : item.holdMs ?? 0,
  });
  const messages = useMemo<DemoMessage[]>(
    () =>
      conversationItems.slice(0, visibleCount).map((item) => ({
        id: item.id,
        kind: item.kind,
        text: item.text,
      })),
    [conversationItems, visibleCount],
  );

  useEffect(() => {
    if (!messagesContainerRef.current) return;

    const container = messagesContainerRef.current;
    requestAnimationFrame(() => {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    });
  }, [messages, typingSide]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container || visibleCount !== 0 || typingSide !== null) return;

    container.scrollTo({ top: 0, behavior: "auto" });
  }, [typingSide, visibleCount]);

  return (
    <section className="py-24 md:py-32 bg-card relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-radial from-cyan/8 via-transparent to-transparent" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-radial from-purple/8 via-transparent to-transparent" />
      </div>

      <div className="container mx-auto px-6 relative">
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <Logo size={96} />
          </div>

          <h2 className="text-headline text-foreground mb-4">
            {t("howItWorks.headingPrefix")}{" "}
            <span className="gradient-text">
              {t("howItWorks.headingHighlight")}
            </span>
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            {t("howItWorks.description")}
          </p>
        </div>

        <div className="max-w-5xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            <div className="flex justify-center">
              <IPhoneMockup>
                <div className="flex h-full flex-col">
                <div className="bg-secondary/30 px-4 py-3 pt-14 flex items-center gap-3 border-b border-border/50">
                  <div className="relative w-10 h-10 flex items-center justify-center">
                    <div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background:
                          "linear-gradient(135deg, hsl(var(--cyan)) 0%, hsl(var(--purple)) 100%)",
                        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
                      }}
                    />
                    <Logo size={40} className="relative z-10" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {t("common.phoneTitle")}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-success" />
                      {t("howItWorks.phoneFlow")}
                    </p>
                  </div>
                </div>

                <div
                  ref={messagesContainerRef}
                  className="message-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
                  style={{
                    scrollbarWidth: "thin",
                    scrollbarColor: "hsl(var(--border)) transparent",
                  }}
                >
                  <AnimatePresence mode="popLayout">
                    {messages.map((msg) => (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.24, ease: "easeInOut" }}
                      >
                        <div
                          className={`flex ${getMessageAlignment(
                            msg.kind,
                            isRtl,
                          )}`}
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
                        </div>
                      </motion.div>
                    ))}

                    {typingSide && (
                      <TypingIndicator type={typingSide} isRtl={isRtl} />
                    )}
                  </AnimatePresence>

                  <div ref={messagesEndRef} />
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
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                {demoSteps.map((step, index) => (
                  <motion.div
                    key={step.id}
                    animate={{
                      opacity: index <= currentStep ? 1 : 0.4,
                      scale: index === currentStep ? 1.01 : 1,
                    }}
                    className={`flex items-start gap-4 p-4 rounded-xl transition-colors ${
                      index === currentStep
                        ? "bg-secondary/70 border border-primary/20"
                        : index < currentStep
                          ? "bg-secondary/40"
                          : "bg-transparent"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        index <= currentStep
                          ? "text-white"
                          : "bg-muted text-muted-foreground"
                      }`}
                      style={{
                        background:
                          index <= currentStep
                            ? "linear-gradient(135deg, hsl(var(--cyan)) 0%, hsl(var(--purple)) 100%)"
                            : undefined,
                      }}
                    >
                      <step.icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm">
                        {step.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {step.description}
                      </p>
                    </div>
                    {index < currentStep && (
                      <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
                    )}
                  </motion.div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
                <div className="text-center">
                  <p className="text-xl font-bold gradient-text">
                    {t("howItWorks.stats.bookingValue")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("howItWorks.stats.bookingLabel")}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold gradient-text">
                    {t("howItWorks.stats.appsValue")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("howItWorks.stats.appsLabel")}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold gradient-text">
                    {t("howItWorks.stats.availabilityValue")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("howItWorks.stats.availabilityLabel")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
