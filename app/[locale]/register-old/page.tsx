"use client";

import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, Sparkles, Loader2 } from "lucide-react";
import Logo from "@/components/Logo";
import { register } from "@/actions/auth-actions";
import PhoneInputWithCountrySelect from "react-phone-number-input";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
};

export default function Register() {
  const t = useTranslations("RegisterOldPage");
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    userName: "",
    businessName: "",
    email: "",
    userMobile: "",
    userCountryCode: "+1",
    password: "",
    confirmPassword: "",
    acceptTerms: false,
    acceptSMS: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      setError(t("validation.passwordsMismatch"));
      setIsLoading(false);
      return;
    }

    // Validate checkboxes
    if (!formData.acceptTerms) {
      setError(t("validation.termsRequired"));
      setIsLoading(false);
      return;
    }

    if (!formData.acceptSMS) {
      setError(t("validation.smsRequired"));
      setIsLoading(false);
      return;
    }

    try {
      // Helper function to combine country code and phone number
      const combinePhoneNumber = (countryCode: string, phoneNumber: string) => {
        if (!phoneNumber.trim()) return undefined;
        // Remove any non-digit characters from phone number
        const cleanNumber = phoneNumber.replace(/\D/g, "");
        // Combine country code and phone number
        return countryCode + cleanNumber;
      };

      // Map form data to match the register action's expected format
      const registerData = {
        name: formData.userName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        // Combine country code and phone number into full number
        mobile_number: combinePhoneNumber(
          formData.userCountryCode,
          formData.userMobile,
        ),
      };

      const result = await register(registerData);

      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        return;
      }
      setIsLoading(false);
      // Registration successful, redirect to onboarding
      router.push("/onboarding");
    } catch {
      setError(t("validation.unexpected"));
      setIsLoading(false);
    }
  };

  const benefits = [
    t("benefits.sms"),
    t("benefits.booking"),
    t("benefits.payments"),
    t("benefits.trial"),
  ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left side - Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-8 relative">
        {/* Subtle background gradient */}
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-bl from-primary/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <motion.div
          className="w-full max-w-xl relative"
          initial="initial"
          animate="animate"
          variants={{
            animate: {
              transition: {
                staggerChildren: 0.1,
              },
            },
          }}
        >
          {/* Logo */}
          <motion.div variants={fadeInUp}>
            <Link
              href="/"
              className="flex items-center justify-center gap-2.5 mb-8"
            >
              <Logo size={32} />
              <span className="text-left leading-tight">
                <span className="block font-medium text-foreground">
                  {t("brand.name")}
                </span>
                <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {t("brand.poweredBy")}
                </span>
              </span>
            </Link>
          </motion.div>

          <motion.h1
            className="text-2xl font-medium text-foreground mb-1"
            variants={fadeInUp}
          >
            {t("title")}
          </motion.h1>
          <motion.p
            className="text-muted-foreground mb-6 text-sm"
            variants={fadeInUp}
          >
            {t("subtitle")}
          </motion.p>

          <motion.form
            onSubmit={handleSubmit}
            className="space-y-4"
            variants={fadeInUp}
          >
            {/* Clear error when user starts typing */}
            {error && (
              <div
                className="mb-2 p-3 rounded-md bg-destructive/10 border border-destructive/20"
                role="alert"
              >
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}
            <div className="flex gap-4">
              <div className="space-y-1.5 w-full">
                <Label htmlFor="userName">{t("form.name")}</Label>
                <Input
                  id="userName"
                  type="text"
                  placeholder={t("form.namePlaceholder")}
                  value={formData.userName}
                  onChange={(e) => {
                    setFormData({ ...formData, userName: e.target.value });
                    setError(null);
                  }}
                  required
                  disabled={isLoading}
                  className="h-10"
                />
              </div>
            </div>

            <div className="flex gap-4">
              <div className="space-y-1.5 w-full">
                <Label htmlFor="email">{t("form.email")}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder={t("form.emailPlaceholder")}
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    setError(null);
                  }}
                  required
                  disabled={isLoading}
                  className="h-10"
                />
                <p className="text-xs text-muted-foreground">
                  {t("form.emailHelp")}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="userMobile">{t("form.mobile")}</Label>

              <PhoneInputWithCountrySelect
                placeholder={t("form.mobilePlaceholder")}
                value={formData.userMobile}
                onChange={(value) => {
                  setFormData({ ...formData, userMobile: value || "" });
                  setError(null);
                }}
                disabled={isLoading}
                defaultCountry="US"
                international
                className="lucien-phone-input h-10"
              />
              <p className="text-xs text-muted-foreground">
                {t("form.mobileHelp")}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">{t("form.password")}</Label>
              <Input
                id="password"
                type="password"
                placeholder={t("form.passwordPlaceholder")}
                value={formData.password}
                onChange={(e) => {
                  setFormData({ ...formData, password: e.target.value });
                  setError(null);
                }}
                required
                disabled={isLoading}
                className="h-10"
              />
              <p className="text-xs text-muted-foreground">
                {t("form.passwordHelp")}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">
                {t("form.confirmPassword")}
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder={t("form.passwordPlaceholder")}
                value={formData.confirmPassword}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    confirmPassword: e.target.value,
                  });
                  setError(null);
                }}
                required
                disabled={isLoading}
                className="h-10"
              />
              {formData.password &&
                formData.confirmPassword &&
                formData.password !== formData.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {t("validation.passwordsMismatch")}
                  </p>
                )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 bg-gradient-to-r from-primary to-accent text-primary-foreground hover:opacity-90 transition-opacity mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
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

            <div className="space-y-3 pt-2">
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
                  required
                  className="mt-1 h-4 w-4 rounded border-input text-primary focus:ring-2 focus:ring-primary disabled:opacity-50 cursor-pointer"
                />
                <Label
                  htmlFor="acceptTerms"
                  className="text-sm text-foreground cursor-pointer"
                >
                  {t("terms.prefix")}{" "}
                  <Link
                    href="/terms"
                    className="underline hover:text-primary transition-colors"
                    target="_blank"
                  >
                    {t("terms.terms")}
                  </Link>{" "}
                  {t("terms.and")}{" "}
                  <Link
                    href="/privacy"
                    className="underline hover:text-primary transition-colors"
                    target="_blank"
                  >
                    {t("terms.privacy")}
                  </Link>
                  <span className="text-destructive"> *</span>
                </Label>
              </div>

              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="acceptSMS"
                  checked={formData.acceptSMS}
                  onChange={(e) => {
                    setFormData({
                      ...formData,
                      acceptSMS: e.target.checked,
                    });
                    setError(null);
                  }}
                  disabled={isLoading}
                  required
                  className="mt-1 h-4 w-4 rounded border-input text-primary focus:ring-2 focus:ring-primary disabled:opacity-50 cursor-pointer"
                />
                <Label
                  htmlFor="acceptSMS"
                  className="text-sm text-foreground cursor-pointer"
                >
                  {t("smsConsent")}
                </Label>
              </div>
            </div>
          </motion.form>

          {/* <motion.div className="relative my-6" variants={fadeInUp}>
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                or continue with
              </span>
            </div>
          </motion.div> */}

          {/* <motion.div variants={fadeInUp}>
            <Button variant="outline" className="w-full h-10" type="button">
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Google
            </Button>
          </motion.div> */}

          <motion.p
            className="text-center text-sm text-muted-foreground mt-6"
            variants={fadeInUp}
          >
            {t("signin.prompt")}{" "}
            <Link
              href="/login"
              className="text-foreground hover:text-primary transition-colors font-medium"
            >
              {t("signin.link")}
            </Link>
          </motion.p>
        </motion.div>
      </div>

      {/* Right side - Benefits */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-card via-card to-muted/20 border-l border-border items-center justify-center p-12 relative overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0">
          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), 
                               linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)`,
              backgroundSize: "60px 60px",
            }}
          />
          {/* Gradient orbs */}
          <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-gradient-to-br from-primary/20 to-transparent rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-[250px] h-[250px] bg-gradient-to-tl from-accent/20 to-transparent rounded-full blur-3xl" />
        </div>

        <motion.div
          className="max-w-md relative"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: 0.8,
            delay: 0.2,
            ease: [0.25, 0.1, 0.25, 1] as const,
          }}
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-xs font-medium mb-8">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {t("visual.badge")}
            </span>
          </div>

          <h2 className="text-2xl font-medium text-foreground mb-4">
            {t("visual.title")}
          </h2>
          <p className="text-muted-foreground mb-8 leading-relaxed">
            {t("visual.description")}
          </p>

          <ul className="space-y-4">
            {benefits.map((benefit, index) => (
              <motion.li
                key={benefit}
                className="flex items-center gap-3"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.4 + index * 0.1,
                  ease: [0.25, 0.1, 0.25, 1] as const,
                }}
              >
                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-primary" />
                </div>
                <span className="text-foreground">{benefit}</span>
              </motion.li>
            ))}
          </ul>

          {/* Lucien Dot decoration */}
          <div className="absolute -bottom-12 -right-12 w-32 h-32 opacity-20">
            <Logo size={128} />
          </div>
        </motion.div>
      </div>
    </div>
  );
}
