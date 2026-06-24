"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  MessageSquare,
  Building2,
  HelpCircle,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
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

export default function Contact() {
  const t = useTranslations("ContactPage");
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    company: "",
    subject: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate form submission
    await new Promise((resolve) => setTimeout(resolve, 1500));

    setIsSubmitting(false);
    setIsSubmitted(true);
    toast({
      title: t("toast.title"),
      description: t("toast.description"),
    });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  if (isSubmitted) {
    return (
      <>
        <main className="flex-1 flex items-center justify-center px-4 relative overflow-hidden">
          {/* Background effects */}
          <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-gradient-to-tl from-accent/10 to-transparent rounded-full blur-3xl pointer-events-none" />

          <motion.div
            className="text-center max-w-md relative"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const }}
          >
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-2xl font-semibold mb-2">
              {t("success.title")}
            </h1>
            <p className="text-muted-foreground mb-6">
              {t("success.description")}
            </p>
            <Button
              asChild
              className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
            >
              <Link href="/">{t("success.backHome")}</Link>
            </Button>
          </motion.div>
        </main>
      </>
    );
  }

  return (
    <>
      {/* Hero */}
      <section className="py-16 md:py-24 px-4 relative overflow-hidden">
        {/* Background effects */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-gradient-to-tl from-accent/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <motion.div
          className="container max-w-6xl mx-auto text-center relative"
          initial="initial"
          animate="animate"
          variants={staggerContainer}
        >
          {/* Lucien Dot */}
          <motion.div className="flex justify-center mb-8" variants={fadeInUp}>
            <Logo size={64} />
          </motion.div>

          <motion.h1
            className="text-4xl md:text-5xl font-bold mb-4"
            variants={fadeInUp}
          >
            {t("hero.title")}
          </motion.h1>
          <motion.p
            className="text-xl text-muted-foreground max-w-2xl mx-auto"
            variants={fadeInUp}
          >
            {t("hero.subtitle")}
          </motion.p>
        </motion.div>
      </section>

      {/* Contact Form & Info */}
      <section className="pb-16 md:pb-24 px-4">
        <div className="container max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Contact Info */}
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.6,
                ease: [0.25, 0.1, 0.25, 1] as const,
              }}
            >
              {[
                {
                  icon: Mail,
                  title: t("info.email.title"),
                  description: t("info.email.description"),
                  content: (
                    <a
                      href="mailto:lucien@lucienfaber.ai"
                      className="text-primary hover:underline"
                    >
                      lucien@lucienfaber.ai
                    </a>
                  ),
                },
                {
                  icon: Phone,
                  title: t("info.phone.title"),
                  description: t("info.phone.description"),
                  content: (
                    <a
                      href="tel:+1-800-LUCIEN"
                      className="text-primary hover:underline"
                    >
                      +1 (800) LUCIEN-AI
                    </a>
                  ),
                },
                {
                  icon: MapPin,
                  title: t("info.address.title"),
                  description: null,
                  content: (
                    <p className="text-sm text-muted-foreground">
                      {t("info.address.line1")}
                      <br />
                      {t("info.address.line2")}
                      <br />
                      {t("info.address.line3")}
                    </p>
                  ),
                },
                {
                  icon: Clock,
                  title: t("info.response.title"),
                  description: null,
                  content: (
                    <p className="text-sm text-muted-foreground">
                      {t("info.response.description")}
                    </p>
                  ),
                },
              ].map((item, index) => (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.5,
                    delay: index * 0.1,
                    ease: [0.25, 0.1, 0.25, 1] as const,
                  }}
                >
                  <Card className="border-border hover:border-primary/20 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10">
                          <item.icon className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-medium mb-1">{item.title}</h3>
                          {item.description && (
                            <p className="text-sm text-muted-foreground mb-2">
                              {item.description}
                            </p>
                          )}
                          {item.content}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>

            {/* Contact Form */}
            <motion.div
              className="lg:col-span-2"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.6,
                delay: 0.2,
                ease: [0.25, 0.1, 0.25, 1] as const,
              }}
            >
              <Card className="border-border">
                <CardContent className="p-6 md:p-8">
                  <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent" />
                    {t("form.title")}
                  </h2>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="name"
                          className="block text-sm font-medium mb-2"
                        >
                          {t("form.name")} *
                        </label>
                        <Input
                          id="name"
                          name="name"
                          placeholder={t("form.namePlaceholder")}
                          required
                          value={formData.name}
                          onChange={handleChange}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="email"
                          className="block text-sm font-medium mb-2"
                        >
                          {t("form.email")} *
                        </label>
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          placeholder={t("form.emailPlaceholder")}
                          required
                          value={formData.email}
                          onChange={handleChange}
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="company"
                          className="block text-sm font-medium mb-2"
                        >
                          {t("form.company")}
                        </label>
                        <Input
                          id="company"
                          name="company"
                          placeholder={t("form.companyPlaceholder")}
                          value={formData.company}
                          onChange={handleChange}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="subject"
                          className="block text-sm font-medium mb-2"
                        >
                          {t("form.subject")} *
                        </label>
                        <Select
                          value={formData.subject}
                          onValueChange={(value) =>
                            setFormData((prev) => ({
                              ...prev,
                              subject: value,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t("form.subjectPlaceholder")} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sales">
                              <div className="flex items-center gap-2">
                                <Building2 size={14} />
                                {t("form.subjects.sales")}
                              </div>
                            </SelectItem>
                            <SelectItem value="support">
                              <div className="flex items-center gap-2">
                                <HelpCircle size={14} />
                                {t("form.subjects.support")}
                              </div>
                            </SelectItem>
                            <SelectItem value="demo">
                              <div className="flex items-center gap-2">
                                <MessageSquare size={14} />
                                {t("form.subjects.demo")}
                              </div>
                            </SelectItem>
                            <SelectItem value="partnership">
                              <div className="flex items-center gap-2">
                                <Building2 size={14} />
                                {t("form.subjects.partnership")}
                              </div>
                            </SelectItem>
                            <SelectItem value="other">
                              <div className="flex items-center gap-2">
                                <Mail size={14} />
                                {t("form.subjects.other")}
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="message"
                        className="block text-sm font-medium mb-2"
                      >
                        {t("form.message")} *
                      </label>
                      <Textarea
                        id="message"
                        name="message"
                        placeholder={t("form.messagePlaceholder")}
                        rows={6}
                        required
                        value={formData.message}
                        onChange={handleChange}
                      />
                    </div>

                    <Button
                      type="submit"
                      size="lg"
                      className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>{t("form.submitting")}</>
                      ) : (
                        <>
                          <Send size={16} className="me-2" />
                          {t("form.submit")}
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>
    </>
  );
}
