"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import PhoneInputWithCountrySelect from "react-phone-number-input";
import { Loader2, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
};

export default function AccessPage() {
  const t = useTranslations("RegisterPage");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    fullName: "",
    businessName: "",
    email: "",
    phone: "",
    website: "",
    socialLink: "",
    notes: "",
    acceptTerms: false,
    acceptSms: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      fullName: formData.fullName.trim(),
      businessName: formData.businessName.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      website: formData.website.trim(),
      socialLink: formData.socialLink.trim(),
      notes: formData.notes.trim(),
      acceptTerms: formData.acceptTerms,
      acceptSms: formData.acceptSms,
    };

    if (!payload.fullName) {
      setError(t("validation.fullNameRequired"));
      return;
    }

    if (!payload.businessName) {
      setError(t("validation.businessNameRequired"));
      return;
    }

    if (!payload.email) {
      setError(t("validation.emailRequired"));
      return;
    }

    if (!payload.phone) {
      setError(t("validation.phoneRequired"));
      return;
    }

    if (!payload.acceptTerms) {
      setError(t("validation.termsRequired"));
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/request-access", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || t("validation.submitFailed"));
      }

      setIsSubmitted(true);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : t("validation.submitFailed"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const details = [
    t("visual.details.access"),
    t("visual.details.onboarding"),
    t("visual.details.sms"),
  ];

  return (
    <div className="min-h-screen bg-background flex">
      <div className="flex-1 flex items-center justify-center px-6 py-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[420px] h-[420px] bg-gradient-to-bl from-primary/8 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[360px] h-[360px] bg-gradient-to-tr from-accent/8 to-transparent rounded-full blur-3xl pointer-events-none" />

        <motion.div
          className="w-full max-w-2xl relative"
          initial="initial"
          animate="animate"
          variants={{
            animate: {
              transition: {
                staggerChildren: 0.08,
              },
            },
          }}
        >
          <motion.div variants={fadeInUp}>
            <Link
              href="/"
              className="flex items-center justify-center lg:justify-start gap-2.5 mb-8"
            >
              <Logo size={32} />
              <span className="font-semibold text-foreground tracking-[0.18em]">
                {t("brand.name")}
              </span>
            </Link>
          </motion.div>

          <motion.div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-xs font-medium mb-5"
            variants={fadeInUp}
          >
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="gradient-text">{t("badge")}</span>
          </motion.div>

          <motion.h1
            className="text-2xl md:text-3xl font-medium text-foreground mb-2"
            variants={fadeInUp}
          >
            {t("title")}
          </motion.h1>
          <motion.p
            className="text-muted-foreground mb-7 max-w-2xl"
            variants={fadeInUp}
          >
            {t("subtitle")}
          </motion.p>

          {isSubmitted ? (
            <motion.div
              className="rounded-2xl border border-border bg-card p-8 shadow-ambient"
              variants={fadeInUp}
            >
              <div className="flex justify-center mb-4">
                <CheckCircle2 className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-xl font-medium text-foreground text-center mb-2">
                {t("success.title")}
              </h2>
              <p className="text-sm text-muted-foreground text-center max-w-lg mx-auto">
                {t("success.description")}
              </p>
              <div className="flex justify-center mt-6">
                <Link href="/">
                  <Button className="btn-gradient">{t("success.backHome")}</Button>
                </Link>
              </div>
            </motion.div>
          ) : (
            <motion.form
              onSubmit={handleSubmit}
              className="space-y-5"
              variants={fadeInUp}
            >
              {error && (
                <div
                  className="p-3 rounded-md bg-destructive/10 border border-destructive/20"
                  role="alert"
                >
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">
                    {t("form.fullName")}{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder={t("form.fullNamePlaceholder")}
                    value={formData.fullName}
                    onChange={(e) => {
                      setFormData({ ...formData, fullName: e.target.value });
                      setError(null);
                    }}
                    disabled={isLoading}
                    required
                    className="h-11"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="businessName">
                    {t("form.businessName")}{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="businessName"
                    type="text"
                    placeholder={t("form.businessNamePlaceholder")}
                    value={formData.businessName}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        businessName: e.target.value,
                      });
                      setError(null);
                    }}
                    disabled={isLoading}
                    required
                    className="h-11"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">
                    {t("form.email")}{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder={t("form.emailPlaceholder")}
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      setError(null);
                    }}
                    disabled={isLoading}
                    required
                    className="h-11"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">
                    {t("form.phone")}{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <PhoneInputWithCountrySelect
                    placeholder={t("form.phonePlaceholder")}
                    value={formData.phone}
                    onChange={(value) => {
                      setFormData({ ...formData, phone: value || "" });
                      setError(null);
                    }}
                    disabled={isLoading}
                    defaultCountry="US"
                    international
                    className="lucien-phone-input h-11"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="website">{t("form.website")}</Label>
                  <Input
                    id="website"
                    type="url"
                    placeholder={t("form.websitePlaceholder")}
                    value={formData.website}
                    onChange={(e) => {
                      setFormData({ ...formData, website: e.target.value });
                      setError(null);
                    }}
                    disabled={isLoading}
                    className="h-11"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="socialLink">{t("form.socialLink")}</Label>
                  <Input
                    id="socialLink"
                    type="url"
                    placeholder={t("form.socialLinkPlaceholder")}
                    value={formData.socialLink}
                    onChange={(e) => {
                      setFormData({ ...formData, socialLink: e.target.value });
                      setError(null);
                    }}
                    disabled={isLoading}
                    className="h-11"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes">{t("form.notes")}</Label>
                <Textarea
                  id="notes"
                  placeholder={t("form.notesPlaceholder")}
                  value={formData.notes}
                  onChange={(e) => {
                    setFormData({ ...formData, notes: e.target.value });
                    setError(null);
                  }}
                  disabled={isLoading}
                  className="min-h-[120px] resize-y"
                />
              </div>

              <div className="rounded-2xl border border-border bg-card/60 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="acceptTerms"
                    checked={formData.acceptTerms}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        acceptTerms: e.target.checked,
                      });
                      setError(null);
                    }}
                    disabled={isLoading}
                    className="mt-1 h-4 w-4 rounded border-input text-primary focus:ring-2 focus:ring-primary disabled:opacity-50 cursor-pointer"
                  />
                  <Label
                    htmlFor="acceptTerms"
                    className="text-sm text-foreground cursor-pointer leading-relaxed"
                  >
                    {t("terms.prefix")}{" "}
                    <Link
                      href="/terms"
                      target="_blank"
                      className="underline underline-offset-4 hover:text-primary transition-colors"
                    >
                      {t("terms.terms")}
                    </Link>{" "}
                    {t("terms.and")}{" "}
                    <Link
                      href="/privacy"
                      target="_blank"
                      className="underline underline-offset-4 hover:text-primary transition-colors"
                    >
                      {t("terms.privacy")}
                    </Link>
                    .
                    <span className="text-destructive"> *</span>
                  </Label>
                </div>

                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="acceptSms"
                    checked={formData.acceptSms}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        acceptSms: e.target.checked,
                      });
                      setError(null);
                    }}
                    disabled={isLoading}
                    className="mt-1 h-4 w-4 rounded border-input text-primary focus:ring-2 focus:ring-primary disabled:opacity-50 cursor-pointer"
                  />
                  <Label
                    htmlFor="acceptSms"
                    className="text-sm text-foreground cursor-pointer leading-relaxed"
                  >
                    {t("smsConsent.text")}
                  </Label>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("smsConsent.seeOur")}{" "}
                    <Link
                      href="/terms"
                      target="_blank"
                      className="underline underline-offset-4 hover:text-primary transition-colors"
                    >
                      {t("smsConsent.terms")}
                    </Link>{" "}
                    {t("smsConsent.and")}{" "}
                    <Link
                      href="/privacy"
                      target="_blank"
                      className="underline underline-offset-4 hover:text-primary transition-colors"
                    >
                      {t("smsConsent.privacy")}
                    </Link>
                    .
                  </p>
                </div>

                <div className="rounded-xl border border-primary/15 bg-primary/5 px-4 py-3">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("smsConsent.notice")}
                  </p>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 btn-gradient"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    {t("form.submitting")}
                  </>
                ) : (
                  t("form.submit")
                )}
              </Button>
            </motion.form>
          )}
        </motion.div>
      </div>

      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-card via-card to-muted/20 border-l border-border items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0">
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `linear-gradient(hsl(var(--foreground)) 1px, transparent 1px),
                               linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)`,
              backgroundSize: "60px 60px",
            }}
          />
          <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-gradient-to-br from-primary/20 to-transparent rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-[250px] h-[250px] bg-gradient-to-tl from-accent/20 to-transparent rounded-full blur-3xl" />
        </div>

        <motion.div
          className="max-w-md relative"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: 0.8,
            delay: 0.2,
            ease: [0.25, 0.1, 0.25, 1] as const,
          }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-xs font-medium mb-8">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            <span className="gradient-text">{t("visual.badge")}</span>
          </div>

          <h2 className="text-2xl font-medium text-foreground mb-4">
            {t("visual.title")}
          </h2>
          <p className="text-muted-foreground leading-relaxed mb-8">
            {t("visual.description")}
          </p>

          <ul className="space-y-4 mb-8">
            {details.map((detail) => (
              <li key={detail} className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <ShieldCheck className="w-3 h-3 text-primary" />
                </div>
                <span className="text-foreground text-sm leading-relaxed">
                  {detail}
                </span>
              </li>
            ))}
          </ul>

          <div className="rounded-2xl border border-border bg-background/80 p-6 shadow-ambient">
            <p className="text-sm font-medium text-foreground mb-2">
              {t("visual.afterTitle")}
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t("visual.afterDescription")}
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
