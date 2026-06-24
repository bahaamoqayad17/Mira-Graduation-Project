"use client";

import { Link } from "@/i18n/navigation";
import Logo from "@/components/Logo";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
};

type LegalLink = {
  href: string;
  label: string;
};

type LegalContact = {
  prefix: string;
  email: string;
  suffix?: string;
};

type LegalSection = {
  title: string;
  paragraphs?: string[];
  emphasis?: string[];
  list?: string[];
  callout?: string;
  links?: LegalLink[];
  contact?: LegalContact;
};

type LegalPolicyPageProps = {
  namespace: "TermsPage" | "PrivacyPage" | "SmsConsentPage";
  accentClass?: string;
};

export default function LegalPolicyPage({
  namespace,
  accentClass = "from-primary/10 to-transparent left-1/4",
}: LegalPolicyPageProps) {
  const t = useTranslations(namespace);
  const sections = t.raw("sections") as LegalSection[];

  return (
    <>
      <section className="pt-36 relative">
        <div
          className={`absolute top-0 w-[400px] h-[400px] bg-gradient-to-br ${accentClass} rounded-full blur-3xl pointer-events-none`}
        />

        <motion.div
          className="container mx-auto px-6 max-w-3xl relative"
          initial="initial"
          animate="animate"
          variants={{
            animate: { transition: { staggerChildren: 0.1 } },
          }}
        >
          <motion.div className="flex justify-center mb-6" variants={fadeInUp}>
            <Logo />
          </motion.div>

          <motion.h1
            className="text-display-sm text-foreground mb-4 text-center"
            variants={fadeInUp}
          >
            {t("title")}
          </motion.h1>
          <motion.p
            className="text-muted-foreground mb-12 text-center"
            variants={fadeInUp}
          >
            {t("lastUpdated")}
          </motion.p>
        </motion.div>
      </section>

      <div className="container mx-auto px-6 max-w-3xl pb-12">
        <div className="space-y-8">
          {sections.map((section, index) => (
            <motion.section
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{
                duration: 0.5,
                delay: index * 0.05,
                ease: [0.25, 0.1, 0.25, 1] as const,
              }}
            >
              <h2 className="text-xl font-medium text-foreground mb-4 flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent" />
                {section.title}
              </h2>

              <div className="text-muted-foreground leading-relaxed space-y-4">
                {section.paragraphs?.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}

                {section.emphasis?.map((paragraph) => (
                  <p key={paragraph} className="font-medium text-foreground">
                    {paragraph}
                  </p>
                ))}

                {section.callout && (
                  <div className="rounded-2xl border border-border bg-card/60 p-5">
                    <p className="text-sm leading-relaxed">
                      {section.callout}
                    </p>
                  </div>
                )}
              </div>

              {section.list && (
                <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4 mt-4">
                  {section.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}

              {section.links && (
                <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4 text-sm">
                  {section.links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              )}

              {section.contact && (
                <p className="text-muted-foreground leading-relaxed mt-4">
                  {section.contact.prefix}{" "}
                  <a
                    href={`mailto:${section.contact.email}`}
                    className="font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary"
                  >
                    {section.contact.email}
                  </a>
                  {section.contact.suffix ?? "."}
                </p>
              )}
            </motion.section>
          ))}
        </div>
      </div>
    </>
  );
}
