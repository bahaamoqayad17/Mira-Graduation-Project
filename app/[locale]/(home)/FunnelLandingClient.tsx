"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCheck,
  CheckCircle2,
  Clipboard,
  Clock,
  Download,
  MessageCircle,
  Scissors,
  Send,
  Sparkles,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CtaKey = "text" | "setup" | "explore";

type PhoneMessage = {
  sender: "client" | "mira";
  name: string;
  text: string;
};

type CarouselStat = {
  value: string;
  label: string;
};

type StorySection = {
  eyebrow: string;
  title: string;
  body: string[];
  stats: CarouselStat[];
};

type TextMiraPrompt = {
  title: string;
  prompt: string;
};

const fadeInUp = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.45, ease: [0.25, 0.1, 0.25, 1] },
};

function StatCarousel({
  stats,
  label,
}: {
  stats: CarouselStat[];
  label?: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % stats.length);
    }, 3600);

    return () => window.clearInterval(interval);
  }, [stats.length]);

  const visibleStats = [
    stats[activeIndex],
    stats[(activeIndex + 1) % stats.length],
  ];

  return (
    <div className="space-y-3">
      {label && (
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
          {label}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {visibleStats.map((stat, index) => (
          <motion.div
            key={`${stat.value}-${activeIndex}-${index}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className={index === 1 ? "hidden sm:block" : ""}
          >
            <div className="h-full rounded-lg border border-border/70 bg-card/70 p-4 shadow-sm backdrop-blur">
              <p className="text-3xl font-semibold tracking-tight text-foreground">
                {stat.value}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {stat.label}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function PhoneDemo() {
  const locale = useLocale();
  const t = useTranslations("FunnelLanding");
  const isRtl = locale === "ar";
  const messages = useMemo(
    () => t.raw("phone.messages") as PhoneMessage[],
    [t],
  );
  const [visibleMessages, setVisibleMessages] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visibleMessages < messages.length) {
      const nextMessage = messages[visibleMessages];
      if (nextMessage?.sender === "mira") {
        setIsTyping(true);
        const typingTimer = window.setTimeout(() => {
          setIsTyping(false);
          setVisibleMessages((current) => current + 1);
        }, 1250);
        return () => window.clearTimeout(typingTimer);
      }

      const timer = window.setTimeout(() => {
        setVisibleMessages((current) => current + 1);
      }, 950);
      return () => window.clearTimeout(timer);
    }

    const resetTimer = window.setTimeout(() => {
      setVisibleMessages(0);
    }, 5200);
    return () => window.clearTimeout(resetTimer);
  }, [messages, visibleMessages]);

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
    <div
      id="phone-demo"
      className="relative mx-auto w-[360px] max-w-[calc(100vw-3rem)] shrink-0"
    >
      <div className="absolute -inset-6 rounded-[3.5rem] bg-gradient-to-br from-cyan/20 via-purple/20 to-primary/10 blur-2xl" />
      <div className="relative rounded-[3rem] border border-white/20 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black p-2 shadow-2xl shadow-primary/20">
        <div className="rounded-[2.45rem] border border-white/10 bg-[#0c0f16] p-3">
          <div className="mx-auto mb-3 h-5 w-28 rounded-full bg-white/90" />
          <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#10131b]">
            <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-4">
              <Logo size={42} className="h-10 w-10" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">
                  {t("phone.title")}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-white/55">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  {t("phone.subtitle")}
                </p>
              </div>
              <Sparkles className="h-4 w-4 text-cyan" />
            </div>

            <div
              ref={messagesRef}
              className="message-scrollbar h-[500px] space-y-3 overflow-y-auto px-4 py-5"
            >
              {messages.slice(0, visibleMessages).map((message, index) => {
                const isClient = message.sender === "client";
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
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.28 }}
                    className={`flex ${justifyClass}`}
                  >
                    <div
                      className={`max-w-[84%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isClient
                          ? "rounded-br-md bg-gradient-to-br from-cyan to-purple text-white"
                          : "rounded-bl-md border border-white/10 bg-white/[0.07] text-white"
                      }`}
                    >
                      <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.14em] opacity-60">
                        {message.name}
                      </p>
                      <p className="whitespace-pre-line text-start">
                        {message.text}
                      </p>
                      <div
                        className={`mt-2 flex items-center gap-1 text-[10px] opacity-55 ${
                          isClient ? "justify-end" : "justify-start"
                        }`}
                      >
                        <span>{t("phone.time")}</span>
                        {isClient && <CheckCheck className="h-3 w-3" />}
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isRtl ? "justify-end" : "justify-start"}`}
                >
                  <div className="rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.07] px-4 py-3">
                    <div className="flex gap-1">
                      {[0, 1, 2].map((dot) => (
                        <span
                          key={dot}
                          className="h-2 w-2 animate-bounce rounded-full bg-white/45"
                          style={{ animationDelay: `${dot * 140}ms` }}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            <div className="border-t border-white/10 bg-white/[0.03] px-4 py-4">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/25 px-3 py-2">
                <span className="flex-1 text-sm text-white/45">
                  {t("phone.input")}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan to-purple text-white">
                  <Send className={`h-4 w-4 ${isRtl ? "-scale-x-100" : ""}`} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TextMiraModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("FunnelLanding");
  const prompts = t.raw("textMiraModal.prompts") as TextMiraPrompt[];
  const steps = t.raw("textMiraModal.steps") as string[];
  const testNumber = "+1 (848) 266-5994";
  const smsNumber = testNumber.replace(/[^\d+]/g, "");
  const vcard = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "FN:MIRA Demo",
    `TEL:${smsNumber}`,
    "END:VCARD",
  ].join("\n");
  const contactHref = `data:text/vcard;charset=utf-8,${encodeURIComponent(
    vcard,
  )}`;

  const copyNumber = async () => {
    await navigator.clipboard?.writeText(testNumber);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto border-border/70 bg-background/95 p-0 backdrop-blur">
        <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
          <div className="border-b border-border bg-card/70 p-6 lg:border-b-0 lg:border-e">
            <DialogHeader>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <MessageCircle className="h-5 w-5 text-primary" />
              </div>
              <DialogTitle className="text-2xl leading-tight">
                {t("textMiraModal.title")}
              </DialogTitle>
              <DialogDescription className="text-base leading-relaxed">
                {t("textMiraModal.description")}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-6 rounded-lg border border-border bg-background/70 p-4">
              <p className="text-sm text-muted-foreground">
                {t("textMiraModal.numberLabel")}
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
                {testNumber}
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                <Button asChild className="btn-gradient text-xs">
                  <a href={`sms:${smsNumber}`}>
                    <MessageCircle className="h-4 w-4" />
                    {t("textMiraModal.actions.openSms")}
                  </a>
                </Button>
                <Button type="button" variant="outline" onClick={copyNumber}>
                  <Clipboard className="me-2 h-4 w-4" />
                  {t("textMiraModal.actions.copy")}
                </Button>
                <Button asChild variant="outline">
                  <a href={contactHref} download="mira-demo.vcf">
                    <Download className="me-2 h-4 w-4" />
                    {t("textMiraModal.actions.save")}
                  </a>
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6">
            <div>
              <p className="mb-3 text-sm font-medium text-foreground">
                {t("textMiraModal.tryTitle")}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {prompts.map((prompt) => (
                  <div
                    key={prompt.title}
                    className="rounded-lg border border-border bg-card/60 p-3"
                  >
                    <p className="text-sm font-medium">{prompt.title}</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      “{prompt.prompt}”
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-medium text-foreground">
                {t("textMiraModal.howTitle")}
              </p>
              <div className="space-y-3">
                {steps.map((step, index) => (
                  <div key={step} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                      {index + 1}
                    </span>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {step}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-primary/20 bg-primary/10 p-4">
              <div className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t("textMiraModal.note")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ExpandableCtas({ onTextMiraClick }: { onTextMiraClick: () => void }) {
  const t = useTranslations("FunnelLanding");
  const router = useRouter();
  const [activeCta, setActiveCta] = useState<CtaKey>("text");

  const ctas = t.raw("cta.items") as Array<{
    key: CtaKey;
    label: string;
    description: string;
  }>;

  const handleClick = (key: CtaKey) => {
    if (key === "text") {
      onTextMiraClick();
      return;
    }

    if (key === "setup") {
      router.push("/setup-mira");
      return;
    }

    if (key === "explore") {
      router.push("/home");
      return;
    }

    document.getElementById("phone-demo")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      {ctas.map((cta) => {
        const isActive = activeCta === cta.key;
        return (
          <button
            key={cta.key}
            onMouseEnter={() => setActiveCta(cta.key)}
            onFocus={() => setActiveCta(cta.key)}
            onClick={() => handleClick(cta.key)}
            className={`group flex min-h-[54px] items-center overflow-hidden rounded-md border px-4 py-3 text-start transition-all duration-300 ${
              isActive
                ? "sm:flex-[1.8] border-primary/40 bg-primary text-primary-foreground shadow-lg shadow-primary/15"
                : "sm:flex-1 border-border bg-card/70 text-foreground hover:border-primary/35"
            }`}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{cta.label}</span>
              <span
                className={`mt-1 block text-xs leading-relaxed transition-all duration-300 ${
                  isActive
                    ? "max-h-12 opacity-90"
                    : "max-h-0 opacity-0 sm:group-hover:max-h-12 sm:group-hover:opacity-70"
                }`}
              >
                {cta.description}
              </span>
            </span>
            <ArrowRight className="ms-3 h-4 w-4 shrink-0" />
          </button>
        );
      })}
    </div>
  );
}

export default function FunnelLandingClient() {
  const t = useTranslations("FunnelLanding");
  const heroStats = t.raw("hero.stats") as CarouselStat[];
  const storySections = t.raw("story.sections") as StorySection[];
  const finalPoints = t.raw("final.points") as string[];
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

      <section className="relative min-h-screen px-6 pb-20 pt-28">
        <div className="container mx-auto grid min-h-[calc(100vh-7rem)] items-center gap-12 lg:grid-cols-[0.95fr_1.05fr]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-3xl"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur">
              <MessageCircle className="h-3.5 w-3.5 text-primary" />
              {t("hero.badge")}
            </div>
            <h1 className="max-w-3xl text-5xl font-semibold leading-[0.95] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              {t("hero.title")}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {t("hero.subtitle")}
            </p>
            <div className="mt-8 max-w-3xl">
              <ExpandableCtas onTextMiraClick={() => setIsTextMiraOpen(true)} />
            </div>
            <div className="mt-8 max-w-2xl">
              <StatCarousel stats={heroStats} label={t("hero.statLabel")} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:justify-self-end"
          >
            <PhoneDemo />
          </motion.div>
        </div>
      </section>

      <main className="relative">
        <motion.section
          className="container mx-auto px-6 py-20 text-center"
          {...fadeInUp}
        >
          <p className="mx-auto max-w-3xl text-3xl font-medium leading-tight text-foreground sm:text-4xl">
            {t("transition.attention")}
          </p>
        </motion.section>

        {storySections.map((section, index) => (
          <motion.section
            key={section.title}
            className="container mx-auto grid gap-10 px-6 py-20 lg:grid-cols-[0.95fr_1.05fr] lg:items-center"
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
        ))}

        <section className="relative px-6 py-24">
          <div className="container mx-auto overflow-hidden rounded-lg border border-border/70 bg-card/80 p-8 shadow-2xl shadow-primary/5 backdrop-blur sm:p-12">
            <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
              <motion.div {...fadeInUp}>
                <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
                  <Scissors className="h-3.5 w-3.5" />
                  {t("final.badge")}
                </div>
                <h2 className="text-4xl font-semibold leading-tight sm:text-6xl">
                  {t("final.title")}
                </h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                  {t("final.subtitle")}
                </p>
                <div className="mt-8 max-w-3xl">
                  <ExpandableCtas
                    onTextMiraClick={() => setIsTextMiraOpen(true)}
                  />
                </div>
              </motion.div>
              <motion.div {...fadeInUp} className="space-y-3">
                {finalPoints.map((point) => (
                  <div
                    key={point}
                    className="flex items-start gap-3 rounded-md border border-border/70 bg-background/60 p-4"
                  >
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {point}
                    </p>
                  </div>
                ))}
              </motion.div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
