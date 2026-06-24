"use client";

import { motion } from "framer-motion";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export default function FAQ() {
  const t = useTranslations("FaqPage");
  const fallbackFaqCategories = [
    {
      title: "General",
      questions: [
        {
          q: "What is Lucien AI?",
          a: "Lucien AI is an AI-powered SMS concierge for service-based businesses. It handles booking, payments, and customer conversations over text message — while you maintain full oversight and control.",
        },
        {
          q: "Who is Lucien AI for?",
          a: "Lucien AI is designed for barbers, salons, wellness centers, med spas, and other service businesses that want to provide a premium booking experience without requiring customers to download an app.",
        },
        {
          q: "Do my customers need to download an app?",
          a: "No. That's the point. Customers simply text your business number. No apps, no accounts, no friction.",
        },
        {
          q: "How quickly can I get started?",
          a: "Most businesses are up and running in under 10 minutes. Connect your calendar, add your services, and you're ready to go.",
        },
      ],
    },
    {
      title: "Payments",
      questions: [
        {
          q: "How do payments work?",
          a: "Lucien AI integrates with Stripe. Customers can pay deposits or full amounts via secure SMS payment links. Funds go directly to your Stripe account.",
        },
        {
          q: "What are the payment processing fees?",
          a: "Stripe's standard processing fees apply (2.9% + $0.30 per transaction). Lucien AI doesn't add any additional payment fees.",
        },
        {
          q: "Can I require deposits for bookings?",
          a: "Yes. You can set deposit requirements per service type. Lucien will automatically request and process deposits during booking.",
        },
      ],
    },
    {
      title: "AI Behavior",
      questions: [
        {
          q: "What does the AI actually do?",
          a: "Lucien handles routine conversations: checking availability, confirming bookings, sending reminders, processing payments, and answering common questions about your services.",
        },
        {
          q: "Can I customize how the AI responds?",
          a: "Yes. You can set the tone (formal or casual), customize responses for common questions, and define your business policies that Lucien will follow.",
        },
        {
          q: "What if the AI makes a mistake?",
          a: "You have full visibility into every conversation. You can intervene at any time, correct bookings, or take over the conversation manually.",
        },
        {
          q: "Is my customer data used to train the AI?",
          a: "No. Your customer conversations and data are never used to train our AI models. Your data stays yours.",
        },
      ],
    },
    {
      title: "Control & Safety",
      questions: [
        {
          q: "Can I pause the AI?",
          a: "Yes. You can pause Lucien at any time from your dashboard. During paused periods, you'll receive messages but Lucien won't auto-respond.",
        },
        {
          q: "What happens with complex requests?",
          a: "When Lucien encounters something outside its training — like a complaint or unusual request — it flags the conversation for human review instead of guessing.",
        },
        {
          q: "Who can access my dashboard?",
          a: "You control access. Invite team members and set permissions for who can view conversations, manage bookings, or adjust settings.",
        },
      ],
    },
    {
      title: "SMS Compliance",
      questions: [
        {
          q: "Is Lucien AI compliant with SMS regulations?",
          a: "Yes. We follow TCPA and carrier guidelines. Customers can opt out at any time by texting STOP, and we maintain proper consent records.",
        },
        {
          q: "Do customers need to consent to SMS?",
          a: "Yes. Initial consent is captured when customers first text your business or when they book through other channels and provide their number.",
        },
        {
          q: "What about HIPAA compliance?",
          a: "Lucien AI is designed with healthcare privacy in mind. Contact us for details about our HIPAA-ready configuration for medical and wellness businesses.",
        },
      ],
    },
  ];

  const faqCategories =
    (t.raw("categories") as typeof fallbackFaqCategories) ??
    fallbackFaqCategories;

  return (
    <>
      {/* Hero Section */}
      <section className="py-16 md:py-24 relative overflow-hidden">
        {/* Background gradient orbs */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-gradient-to-tl from-accent/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-6 relative">
          <motion.div
            className="text-center max-w-2xl mx-auto mb-16"
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            {/* Lucien Dot */}
            <motion.div
              className="flex justify-center mb-8"
              variants={fadeInUp}
            >
              <Logo size={64} />
            </motion.div>

            <motion.h1
              className="text-display-sm md:text-display text-foreground mb-6"
              variants={fadeInUp}
            >
              {t("hero.title")}
            </motion.h1>
            <motion.p
              className="text-lg text-muted-foreground"
              variants={fadeInUp}
            >
              {t("hero.subtitle")}
            </motion.p>
          </motion.div>

          <div className="max-w-3xl mx-auto space-y-12">
            {faqCategories.map((category, categoryIndex) => (
              <motion.div
                key={category.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{
                  duration: 0.5,
                  delay: categoryIndex * 0.1,
                  ease: [0.25, 0.1, 0.25, 1] as const,
                }}
              >
                <h2 className="text-xl font-medium text-foreground mb-6 pb-2 border-b border-border flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent" />
                  {category.title}
                </h2>
                <Accordion type="single" collapsible className="space-y-3">
                  {category.questions.map((faq, index) => (
                    <AccordionItem
                      key={index}
                      value={`${category.title}-${index}`}
                      className="border border-border rounded-lg px-6 data-[state=open]:bg-card data-[state=open]:border-primary/20 transition-colors"
                    >
                      <AccordionTrigger className="text-left text-foreground hover:no-underline py-5">
                        {faq.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground pb-5 leading-relaxed">
                        {faq.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </motion.div>
            ))}
          </div>

          {/* Contact CTA */}
          <motion.div
            className="mt-20 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.6,
              ease: [0.25, 0.1, 0.25, 1] as const,
            }}
          >
            <div className="inline-flex flex-col items-center p-8 rounded-2xl bg-gradient-to-br from-card to-card/50 border border-border">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center mb-4">
                <MessageCircle className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">
                {t("cta.title")}
              </h3>
              <p className="text-muted-foreground mb-4">
                {t("cta.description")}
              </p>
              <Link href="/contact">
                <Button
                  variant="hero"
                  className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
                >
                  {t("cta.button")}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  );
}
