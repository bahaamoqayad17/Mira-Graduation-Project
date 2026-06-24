"use client";

import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  CreditCard,
  ReceiptText,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import Logo from "@/components/Logo";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

export default function Pricing() {
  const t = useTranslations("PricingPage");
  const features = t.raw("model.features") as string[];
  const billingSteps = [
    {
      icon: CreditCard,
      title: t("billing.steps.card.title"),
      description: t("billing.steps.card.description"),
    },
    {
      icon: CalendarCheck,
      title: t("billing.steps.usage.title"),
      description: t("billing.steps.usage.description"),
    },
    {
      icon: ReceiptText,
      title: t("billing.steps.charge.title"),
      description: t("billing.steps.charge.description"),
    },
  ];

  const fallbackFaqs = [
    {
      question: "How does MIRA pricing work?",
      answer:
        "MIRA bills $50/month for each active bookable provider seat, plus $0.75 for each confirmed or completed booking.",
    },
    {
      question: "How is my card saved?",
      answer:
        "Card details are saved securely through Stripe. MIRA stores the Stripe customer and payment method references, not raw card data.",
    },
    {
      question: "Can I cancel anytime?",
      answer:
        "Yes. There are no long-term contracts. Cancel anytime from your dashboard and you won't be charged for the next period.",
    },
    {
      question: "Do SMS messages cost extra?",
      answer:
        "No. The usage fee is tied to confirmed or completed bookings, not every message.",
    },
    {
      question: "When will I be charged?",
      answer:
        "Your saved card is charged monthly for active provider seats plus booking usage from the billing period.",
    },
  ];
  const faqs = (t.raw("faqs.items") as typeof fallbackFaqs) ?? fallbackFaqs;

  return (
    <>
      <section className="relative overflow-hidden py-16 md:py-24">
        <div className="absolute left-1/4 top-0 h-[400px] w-[400px] rounded-full bg-cyan/5 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-[500px] w-[500px] rounded-full bg-purple/5 blur-3xl" />

        <div className="container relative mx-auto px-6">
          <motion.div
            className="mx-auto mb-16 max-w-2xl text-center"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
          >
            <motion.div
              className="mb-8 flex justify-center"
              animate={{ scale: [1, 1.02, 1], opacity: [1, 0.95, 1] }}
              transition={{
                duration: 6,
                ease: "easeInOut",
                repeat: Infinity,
              }}
            >
              <Logo size={80} />
            </motion.div>

            <h1 className="text-display-sm text-foreground md:text-display">
              {t("hero.titlePrefix")}{" "}
              <span className="gradient-text">{t("hero.titleHighlight")}</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              {t("hero.subtitle")}
            </p>
          </motion.div>

          <motion.div
            className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[0.9fr_1.1fr]"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.div
              variants={fadeInUp}
              className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 shadow-ambient-lg md:p-10"
            >
              <div className="absolute left-0 right-0 top-0 h-1 bg-gradient-to-r from-cyan via-purple to-magenta" />

              <div className="mb-8">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan/20 bg-gradient-to-r from-cyan/10 to-purple/10 px-3 py-1.5 text-xs font-medium">
                  <span className="gradient-text">{t("model.badge")}</span>
                </div>
                <h2 className="mb-3 text-2xl font-medium text-foreground">
                  {t("model.name")}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t("model.description")}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-background/70 p-5">
                  <p className="text-sm text-muted-foreground">
                    {t("model.base.label")}
                  </p>
                  <p className="mt-2 text-4xl font-medium gradient-text">
                    {t("model.base.value")}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background/70 p-5">
                  <p className="text-sm text-muted-foreground">
                    {t("model.usage.label")}
                  </p>
                  <p className="mt-2 text-4xl font-medium gradient-text">
                    {t("model.usage.value")}
                  </p>
                </div>
              </div>

              <motion.ul
                className="my-8 space-y-4"
                variants={staggerContainer}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
              >
                {features.map((feature) => (
                  <motion.li
                    key={feature}
                    className="flex items-start gap-3"
                    variants={fadeInUp}
                  >
                    <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan/20 to-purple/20">
                      <Check className="h-3 w-3 text-primary" />
                    </div>
                    <span className="text-sm text-foreground">{feature}</span>
                  </motion.li>
                ))}
              </motion.ul>

              <Link href="/setup-mira" className="block">
                <Button size="lg" className="w-full btn-gradient group">
                  {t("actions.requestAccess")}
                  <ArrowRight className="ms-2 h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </Button>
              </Link>
            </motion.div>

            <motion.div variants={fadeInUp} className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-8 shadow-ambient-lg md:p-10">
                <h3 className="text-xl font-medium text-foreground">
                  {t("billing.title")}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {t("billing.description")}
                </p>
                <div className="mt-8 space-y-4">
                  {billingSteps.map((step) => {
                    const Icon = step.icon;
                    return (
                      <div
                        key={step.title}
                        className="flex gap-4 rounded-lg border border-border/70 bg-background/60 p-4"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {step.title}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                            {step.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-primary/20 bg-primary/10 p-6">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t("billing.note")}
                </p>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            className="mt-12 text-center"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
          >
            <p className="mb-4 text-muted-foreground">
              {t("enterprise.note")}
            </p>
            <Link href="/contact">
              <Button variant="outline" className="border-border/80">
                {t("enterprise.cta")}
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="border-t border-border/50 py-16">
        <div className="container mx-auto px-6">
          <motion.div
            className="mx-auto max-w-2xl"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.h2
              className="mb-12 text-center text-headline text-foreground"
              variants={fadeInUp}
            >
              {t("faqs.title")}
            </motion.h2>

            <Accordion type="single" collapsible className="space-y-3">
              {faqs.map((faq, index) => (
                <motion.div key={faq.question} variants={fadeInUp}>
                  <AccordionItem
                    value={`item-${index}`}
                    className="rounded-xl border border-border/50 px-6 transition-colors data-[state=open]:bg-card/50"
                  >
                    <AccordionTrigger className="py-5 text-left text-sm text-foreground hover:no-underline">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="pb-5 text-sm text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                </motion.div>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </section>
    </>
  );
}
