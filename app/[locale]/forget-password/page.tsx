"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Mail, CheckCircle } from "lucide-react";
import Logo from "@/components/Logo";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
};

export default function ForgotPassword() {
  const t = useTranslations("ForgetPasswordPage");
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate sending reset email
    setIsSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left side - Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 relative overflow-hidden">
        {/* Subtle background gradient */}
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-bl from-primary/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <motion.div
          className="w-full max-w-sm relative"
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
            <Link href="/" className="flex items-center gap-2.5 mb-12">
              <Logo size={32} />
                <span className="leading-tight">
                  <span className="block font-medium text-foreground">
                    {t("brand.name")}
                  </span>
                  <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t("brand.poweredBy")}
                  </span>
                </span>
            </Link>
          </motion.div>

          {!isSubmitted ? (
            <>
              <motion.h1
                className="text-2xl font-medium text-foreground mb-2"
                variants={fadeInUp}
              >
                {t("title")}
              </motion.h1>
              <motion.p
                className="text-muted-foreground mb-8"
                variants={fadeInUp}
              >
                {t("subtitle")}
              </motion.p>

              <motion.form
                onSubmit={handleSubmit}
                className="space-y-6"
                variants={fadeInUp}
              >
                <div className="space-y-2">
                  <Label htmlFor="email">{t("form.email")}</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder={t("form.emailPlaceholder")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="h-11 pl-10"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 bg-gradient-to-r from-primary to-accent text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  {t("form.submit")}
                </Button>
              </motion.form>

              <motion.div className="mt-8" variants={fadeInUp}>
                <Link
                  href="/login"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft size={16} />
                  {t("backToSignIn")}
                </Link>
              </motion.div>
            </>
          ) : (
            <>
              <motion.div
                className="text-center"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
              >
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-8 h-8 text-primary" />
                </div>
                <h1 className="text-2xl font-medium text-foreground mb-2">
                  {t("success.title")}
                </h1>
                <p className="text-muted-foreground mb-8">
                  {t("success.descriptionPrefix")}{" "}
                  <span className="font-medium text-foreground">{email}</span>
                </p>

                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {t("success.didNotReceive")}{" "}
                    <button
                      onClick={() => setIsSubmitted(false)}
                      className="text-foreground hover:text-primary transition-colors font-medium"
                    >
                      {t("success.tryAgain")}
                    </button>
                  </p>

                  <Link
                    href="/login"
                    className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ArrowLeft size={16} />
                    {t("backToSignIn")}
                  </Link>
                </div>
              </motion.div>
            </>
          )}
        </motion.div>
      </div>

      {/* Right side - Visual */}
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
          className="max-w-md relative text-center"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: 0.8,
            delay: 0.2,
            ease: [0.25, 0.1, 0.25, 1] as const,
          }}
        >
          {/* Large Lucien Dot */}
          <motion.div
            className="w-32 h-32 mx-auto mb-8"
            animate={{ scale: [1, 1.02, 1], opacity: [1, 0.95, 1] }}
            transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
          >
            <div className="relative w-full h-full">
              <Logo size={96} />
            </div>
          </motion.div>

          <h2 className="text-2xl font-medium text-foreground mb-4">
            {t("visual.title")}
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            {t("visual.description")}
          </p>
        </motion.div>
      </div>
    </div>
  );
}
