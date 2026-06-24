"use client";

import { motion } from "framer-motion";
import { Check, MessageSquare } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StepProps } from "./types";
import type { AiTone } from "@/types/ai";
import { TONE_DEFAULT_MESSAGES } from "@/types/ai";
import { useTranslations } from "next-intl";

const TONE_OPTIONS: {
  id: AiTone;
  name: string;
  emoji: string;
  description: string;
  example: string;
}[] = [
  {
    id: "professional",
    name: "Professional",
    emoji: "👔",
    description: "Formal and business-like communication",
    example:
      "Good afternoon! I'd be happy to assist you with scheduling your appointment.",
  },
  {
    id: "friendly",
    name: "Friendly",
    emoji: "😊",
    description: "Warm and approachable conversation style",
    example: "Hey there! Absolutely, I'd love to help you book an appointment!",
  },
  {
    id: "casual",
    name: "Casual",
    emoji: "✌️",
    description: "Relaxed and conversational",
    example: "Hey! Sure thing, let me get you set up real quick.",
  },
  {
    id: "empathetic",
    name: "Empathetic",
    emoji: "💙",
    description: "Caring and understanding",
    example:
      "I'm here to help and I want to make sure we get this right for you.",
  },
  {
    id: "confident",
    name: "Confident",
    emoji: "💪",
    description: "Assured and capable",
    example: "I'm here to help you with confidence. How can I assist you today?",
  },
  {
    id: "playful",
    name: "Playful",
    emoji: "😄",
    description: "Light and fun",
    example: "Hey there! Ready to help—what's on your mind today?",
  },
  {
    id: "direct",
    name: "Direct",
    emoji: "🎯",
    description: "Clear and to the point",
    example: "Hello. How can I help you?",
  },
  {
    id: "persuasive",
    name: "Persuasive",
    emoji: "✨",
    description: "Encouraging and action-oriented",
    example: "Great to hear from you. How can I help you get started today?",
  },
  {
    id: "neutral",
    name: "Neutral",
    emoji: "📋",
    description: "Balanced and neutral",
    example: "Hello. How may I assist you?",
  },
  {
    id: "custom",
    name: "Custom",
    emoji: "✏️",
    description: "Define your own personality",
    example: "Write your own style...",
  },
];

export default function AIPersonalityStep({
  formData,
  setFormData,
  error,
}: StepProps) {
  const t = useTranslations("OnboardingPage.ai");
  const tones = t.raw("tones") as Record<
    AiTone,
    { name: string; description: string; example: string }
  >;

  return (
    <motion.div
      key="step2"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      <div>
        <h1 className="text-2xl font-semibold text-foreground mb-2">
          {t("title")}
        </h1>
        <p className="text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      {error && (
        <div
          className="p-4 rounded-md bg-destructive/10 border border-destructive/20"
          role="alert"
        >
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div className="grid gap-4">
        {TONE_OPTIONS.map((tone) => {
          const defaults = TONE_DEFAULT_MESSAGES[tone.id];
          const isSelected = formData.aiTone === tone.id;
          return (
            <div
              key={tone.id}
              onClick={() => {
                const hasGreeting = !!formData.greetingMessage?.trim();
                const hasFallback = !!formData.fallbackMessage?.trim();
                setFormData({
                  ...formData,
                  aiTone: tone.id,
                  greetingMessage:
                    hasGreeting ? formData.greetingMessage : (defaults?.greetingMessage ?? ""),
                  fallbackMessage:
                    hasFallback ? formData.fallbackMessage : (defaults?.fallbackMessage ?? ""),
                });
              }}
              className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${
                isSelected
                  ? "border-primary bg-gradient-to-r from-primary/5 to-accent/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <div className="flex items-start gap-4">
                <span className="text-3xl">{tone.emoji}</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-foreground">
                      {tones[tone.id]?.name ?? tone.name}
                    </h3>
                    {isSelected && (
                      <Check className="w-5 h-5 text-primary" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {tones[tone.id]?.description ?? tone.description}
                  </p>
                  {tone.id !== "custom" && (
                    <div className="mt-3 space-y-2">
                      <div className="p-3 bg-secondary/50 rounded-lg">
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                          <MessageSquare className="w-4 h-4" />
                          {t("example")}
                        </p>
                        <p className="text-sm text-foreground mt-1 italic">
                          &quot;{tones[tone.id]?.example ?? tone.example}&quot;
                        </p>
                      </div>
                      {isSelected && defaults && (
                        <div className="p-3 bg-primary/5 rounded-lg space-y-2">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("greetingPreview")}
                            </p>
                            <p className="text-xs text-foreground">
                              &quot;{formData.greetingMessage || defaults.greetingMessage}&quot;
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("fallbackPreview")}
                            </p>
                            <p className="text-xs text-foreground">
                              &quot;{formData.fallbackMessage || defaults.fallbackMessage}&quot;
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        className="space-y-4"
      >
        <div className="space-y-2">
          <Label htmlFor="greetingMessage">
            {t("greeting")} <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="greetingMessage"
            value={formData.greetingMessage || ""}
            onChange={(e) =>
              setFormData({
                ...formData,
                greetingMessage: e.target.value,
              })
            }
            placeholder={t("greetingPlaceholder")}
            className="min-h-[100px]"
            required
          />
          <p className="text-xs text-muted-foreground">
            {t("greetingHelp")}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fallbackMessage">
            {t("fallback")} <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="fallbackMessage"
            value={formData.fallbackMessage || ""}
            onChange={(e) =>
              setFormData({
                ...formData,
                fallbackMessage: e.target.value,
              })
            }
            placeholder={t("fallbackPlaceholder")}
            className="min-h-[100px]"
            required
          />
          <p className="text-xs text-muted-foreground">
            {t("fallbackHelp")}
          </p>
        </div>
      </motion.div>

      <motion.div
      initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="space-y-4">
        
          <div className="space-y-2">
            <Label htmlFor="customPrompt">{t("customPrompt")}</Label>
            <Textarea
              id="customPrompt"
              value={formData.customPrompt}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  customPrompt: e.target.value,
                })
              }
              placeholder={t("customPromptPlaceholder")}
              className="min-h-[120px]"
            />
          </div>
      </motion.div>

    </motion.div>
  );
}
