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
  const faqCategories = t.raw("categories") as Array<{
    title: string;
    questions: Array<{
      q: string;
      a: string;
    }>;
  }>;

  return (
    <>
      <section className="relative overflow-hidden py-16 md:py-24">
        <div className="pointer-events-none absolute left-1/4 top-0 h-[500px] w-[500px] rounded-full bg-gradient-to-br from-primary/10 to-transparent blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 h-[400px] w-[400px] rounded-full bg-gradient-to-tl from-accent/10 to-transparent blur-3xl" />

        <div className="container relative mx-auto px-6">
          <motion.div
            className="mx-auto mb-16 max-w-2xl text-center"
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            <motion.div className="mb-8 flex justify-center" variants={fadeInUp}>
              <Logo size={64} />
            </motion.div>

            <motion.h1
              className="mb-6 text-display-sm text-foreground md:text-display"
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

          <div className="mx-auto max-w-3xl space-y-12">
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
                <h2 className="mb-6 flex items-center gap-3 border-b border-border pb-2 text-xl font-medium text-foreground">
                  <span className="h-2 w-2 rounded-full bg-gradient-to-r from-primary to-accent" />
                  {category.title}
                </h2>
                <Accordion type="single" collapsible className="space-y-3">
                  {category.questions.map((faq, index) => (
                    <AccordionItem
                      key={index}
                      value={`${category.title}-${index}`}
                      className="rounded-lg border border-border px-6 transition-colors data-[state=open]:border-primary/20 data-[state=open]:bg-card"
                    >
                      <AccordionTrigger className="py-5 text-left text-foreground hover:no-underline">
                        {faq.q}
                      </AccordionTrigger>
                      <AccordionContent className="pb-5 leading-relaxed text-muted-foreground">
                        {faq.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </motion.div>
            ))}
          </div>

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
            <div className="inline-flex flex-col items-center rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary/10 to-accent/10">
                <MessageCircle className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-2 text-lg font-medium text-foreground">
                {t("cta.title")}
              </h3>
              <p className="mb-4 text-muted-foreground">{t("cta.description")}</p>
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
