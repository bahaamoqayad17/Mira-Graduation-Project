"use client";

import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import IPhoneMockup from "./IPhoneMockup";
import Logo from "@/components/Logo";
import { useState, useEffect, useMemo, useRef } from "react";
import { CheckCheck, Send } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";

interface HeroMessage {
  type: "customer" | "ai";
  message: string;
  time: string;
}

const PhoneContent = () => {
  const locale = useLocale();
  const t = useTranslations("HomePage");
  const isRtl = locale === "ar";
  const [visibleMessages, setVisibleMessages] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const times = useMemo(
    () =>
      isRtl
        ? ["9:14 ص", "9:14 ص", "9:15 ص", "9:15 ص"]
        : ["9:14 AM", "9:14 AM", "9:15 AM", "9:15 AM"],
    [isRtl],
  );
  const conversation = useMemo<HeroMessage[]>(
    () => [
      {
        type: "customer",
        message: t("hero.conversation.customerRequest"),
        time: times[0],
      },
      {
        type: "ai",
        message: t("hero.conversation.aiOptions"),
        time: times[1],
      },
      {
        type: "customer",
        message: t("hero.conversation.customerChoice"),
        time: times[2],
      },
      {
        type: "ai",
        message: t("hero.conversation.aiConfirmation"),
        time: times[3],
      },
    ],
    [t, times],
  );

  useEffect(() => {
    if (visibleMessages < conversation.length) {
      const isAIMessage = conversation[visibleMessages]?.type === "ai";

      if (isAIMessage) {
        setIsTyping(true);
        const typingTimer = setTimeout(() => {
          setIsTyping(false);
          setVisibleMessages((prev) => prev + 1);
        }, 1500);
        return () => clearTimeout(typingTimer);
      }

      const timer = setTimeout(() => {
        setVisibleMessages((prev) => prev + 1);
      }, 900);
      return () => clearTimeout(timer);
    }

    const resetTimer = setTimeout(() => {
      setVisibleMessages(0);
    }, 4200);
    return () => clearTimeout(resetTimer);
  }, [conversation, visibleMessages]);

  return (
    <>
      <div className="bg-secondary/30 px-4 py-3 pt-14 flex items-center gap-3 border-b border-border/50">
        <div className="relative">
          <Logo size={40} className="w-10 h-10" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">
            {t("common.phoneTitle")}
          </p>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            {t("hero.flow")}
          </p>
        </div>
      </div>

      <div className="h-[460px] p-4 pb-20 space-y-3 overflow-hidden overflow-y-auto message-scrollbar">
        {conversation.slice(0, visibleMessages).map((msg, index) => (
          <div
            key={`${msg.type}-${index}-${msg.time}`}
            className={`flex ${
              msg.type === "customer"
                ? isRtl
                  ? "justify-start"
                  : "justify-end"
                : isRtl
                  ? "justify-end"
                  : "justify-start"
            }`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-2.5 ${
                msg.type === "customer"
                  ? "text-white rounded-br-md"
                  : "bg-muted/80 text-foreground rounded-bl-md"
              }`}
              style={{
                background:
                  msg.type === "customer"
                    ? "linear-gradient(135deg, hsl(var(--cyan)) 0%, hsl(var(--purple)) 100%)"
                    : undefined,
              }}
            >
              <p className="text-start text-sm leading-relaxed whitespace-pre-line">
                {msg.message}
              </p>

              <div
                className={`flex items-center gap-1 mt-1 ${
                  msg.type === "customer"
                    ? isRtl
                      ? "justify-start"
                      : "justify-end"
                    : isRtl
                      ? "justify-end"
                      : "justify-start"
                }`}
              >
                <span className="text-[10px] opacity-60">{msg.time}</span>
                {msg.type === "customer" && (
                  <CheckCheck className="w-3 h-3 opacity-60" />
                )}
              </div>
            </div>
          </div>
        ))}

        {isTyping && (
          <div
            className={`flex animate-fade-in ${
              isRtl ? "justify-end" : "justify-start"
            }`}
          >
            <div className="bg-secondary/60 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1">
                <span
                  className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce"
                  style={{ animationDelay: "0ms" }}
                />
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

      <div className="px-4 py-3 border-t border-border/50 bg-card/30">
        <div className="flex items-center gap-2">
          <div className="flex-1 bg-secondary/50 rounded-full px-4 py-2">
            <span className="block text-start text-sm text-muted-foreground">
              {t("hero.inputPlaceholder")}
            </span>
          </div>
          <button className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan to-purple flex items-center justify-center text-white">
            <Send className={`w-4 h-4 ${isRtl ? "-scale-x-100" : ""}`} />
          </button>
        </div>
      </div>
    </>
  );
};

export default function HeroSection() {
  const containerRef = useRef<HTMLElement>(null);
  const router = useRouter();
  const t = useTranslations("HomePage");
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const gridY = useTransform(scrollYProgress, [0, 1], [0, 100]);
  const orb1Y = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const orb2Y = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const orb1X = useTransform(scrollYProgress, [0, 1], [0, -50]);
  const orb2X = useTransform(scrollYProgress, [0, 1], [0, 50]);

  return (
    <section
      ref={containerRef}
      className="relative min-h-screen flex items-center justify-center pt-20 pb-16 overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-radial opacity-60" />

      <motion.div className="absolute inset-0" style={{ y: gridY }}>
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: `
              linear-gradient(hsl(var(--foreground) / 0.5) 1px, transparent 1px),
              linear-gradient(90deg, hsl(var(--foreground) / 0.5) 1px, transparent 1px)
            `,
            backgroundSize: "60px 60px",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: `
              linear-gradient(hsl(var(--foreground)) 1px, transparent 1px),
              linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)
            `,
            backgroundSize: "15px 15px",
          }}
        />
      </motion.div>

      <motion.div
        className="absolute top-1/4 left-1/6 w-[500px] h-[500px] rounded-full blur-3xl"
        style={{
          y: orb1Y,
          x: orb1X,
          background:
            "radial-gradient(circle at 35% 35%, hsl(var(--cyan) / 0.16), transparent 66%)",
        }}
      />
      <motion.div
        className="absolute bottom-1/4 right-1/6 w-[600px] h-[600px] rounded-full blur-3xl"
        style={{
          y: orb2Y,
          x: orb2X,
          background:
            "radial-gradient(circle at 40% 38%, hsl(var(--purple) / 0.16), transparent 68%)",
        }}
      />
      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full blur-3xl"
        style={{
          y: useTransform(scrollYProgress, [0, 1], [0, 80]),
          background:
            "radial-gradient(circle at 48% 40%, hsl(var(--magenta) / 0.1), transparent 70%)",
        }}
      />

      <div className="container mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-20 items-center max-w-7xl mx-auto">
          <div className="text-center lg:text-start order-1 lg:order-1">
            <div className="flex justify-center lg:justify-start mb-10 animate-fade-in">
              <div className="flex items-center gap-3 text-start">
                <Logo size={56} />
                <div>
                  <p className="font-semibold text-foreground leading-tight tracking-[0.18em]">
                    {t("common.brand")}
                  </p>
                  <p className="text-xs text-muted-foreground tracking-[0.12em] uppercase">
                    {t("common.assistant")}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="inline-flex items-center px-3 py-1.5 rounded-full bg-secondary/60 border border-border/50 mb-6 animate-fade-in"
              style={{ animationDelay: "0.1s" }}
            >
              <span className="text-xs font-medium gradient-text">
                {t("hero.badge")}
              </span>
            </div>

            <h1
              className="text-display text-foreground mb-6 animate-slide-up"
              style={{ animationDelay: "0.2s" }}
            >
              {t("hero.title")}
            </h1>

            <p
              className="text-lg text-muted-foreground max-w-xl mx-auto lg:ms-0 lg:me-auto mb-10 leading-relaxed animate-slide-up"
              style={{ animationDelay: "0.3s" }}
            >
              {t("hero.description")}
            </p>

            <p
              className="text-sm text-muted-foreground/90 max-w-xl mx-auto lg:ms-0 lg:me-auto mb-8 leading-relaxed animate-slide-up"
              style={{ animationDelay: "0.35s" }}
            >
              {t("hero.supporting")}
            </p>

            <div
              className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 animate-slide-up"
              style={{ animationDelay: "0.4s" }}
            >
              <Button
                size="lg"
                className="btn-gradient group px-8 h-12 text-base"
                onClick={() => router.push("/setup-mira")}
              >
                {t("common.requestAccess")}
                <ArrowRight className="ms-2 h-4 w-4 group-hover:translate-x-1 transition-transform rtl:group-hover:-translate-x-1" />
              </Button>
              <Link href="/contact">
                <Button
                  variant="outline"
                  size="lg"
                  className="px-8 h-12 text-base border-border/80 hover:bg-secondary/50"
                >
                  {t("hero.contact")}
                </Button>
              </Link>
            </div>
          </div>

          <div
            className="flex justify-center order-2 lg:order-2 animate-fade-in"
            style={{ animationDelay: "0.5s" }}
          >
            <div className="flex flex-col items-center">
              <IPhoneMockup>
                <PhoneContent />
              </IPhoneMockup>
              <p className="mt-6 text-sm text-muted-foreground text-center max-w-sm leading-relaxed">
                {t("hero.phoneCaption")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
