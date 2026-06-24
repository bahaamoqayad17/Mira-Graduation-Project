"use client";

import { useTranslations } from "next-intl";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import type { AiSettings, AiTone, AiResponseLength } from "@/types/ai";
import { TONE_DEFAULT_MESSAGES } from "@/types/ai";

interface SettingsTabProps {
  customPrompt: string;
  setCustomPrompt: (value: string) => void;
  aiSettings: AiSettings;
  setAiSettings: (
    value: AiSettings | ((prev: AiSettings) => AiSettings),
  ) => void;
}

export default function SettingsTab({
  customPrompt,
  setCustomPrompt,
  aiSettings,
  setAiSettings,
}: SettingsTabProps) {
  const t = useTranslations("DashboardAiTraining.settings");

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("customPrompt.title")}</CardTitle>
          <CardDescription>
            {t("customPrompt.description")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder={t("customPrompt.placeholder")}
            className="min-h-[200px] font-mono text-sm"
          />
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {t("customPrompt.characters", { count: customPrompt.length })}
            </span>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>{t("greeting.title")}</Label>
            <p className="text-sm text-muted-foreground">
              {t("greeting.description")}
            </p>
            <Textarea
              value={aiSettings.greetingMessage ?? ""}
              onChange={(e) =>
                setAiSettings({
                  ...aiSettings,
                  greetingMessage: e.target.value || undefined,
                })
              }
              placeholder={
                TONE_DEFAULT_MESSAGES[aiSettings.tone].greetingMessage ||
                t("greeting.placeholder")
              }
              className="min-h-[80px]"
            />
          </div>

          <div className="space-y-2">
            <Label>{t("fallback.title")}</Label>
            <p className="text-sm text-muted-foreground">
              {t("fallback.description")}
            </p>
            <Textarea
              value={aiSettings.fallbackMessage ?? ""}
              onChange={(e) =>
                setAiSettings({
                  ...aiSettings,
                  fallbackMessage: e.target.value || undefined,
                })
              }
              placeholder={
                TONE_DEFAULT_MESSAGES[aiSettings.tone].fallbackMessage ||
                t("fallback.placeholder")
              }
              className="min-h-[80px]"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("behavior.title")}</CardTitle>
          <CardDescription>
            {t("behavior.description")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>{t("behavior.tone")}</Label>
            <Select
              value={aiSettings.tone}
              onValueChange={(value) => {
                const tone = value as AiTone;
                const defaults = TONE_DEFAULT_MESSAGES[tone];
                // Only apply tone defaults when current values are empty (preserve API or user-edited values)
                const hasGreeting = aiSettings.greetingMessage?.trim();
                const hasFallback = aiSettings.fallbackMessage?.trim();
                setAiSettings({
                  ...aiSettings,
                  tone,
                  greetingMessage: hasGreeting
                    ? aiSettings.greetingMessage
                    : defaults.greetingMessage || undefined,
                  fallbackMessage: hasFallback
                    ? aiSettings.fallbackMessage
                    : defaults.fallbackMessage || undefined,
                });
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="professional">
                  {t("tones.professional")}
                </SelectItem>
                <SelectItem value="friendly">{t("tones.friendly")}</SelectItem>
                <SelectItem value="casual">{t("tones.casual")}</SelectItem>
                <SelectItem value="custom">{t("tones.custom")}</SelectItem>
                <SelectItem value="empathetic">
                  {t("tones.empathetic")}
                </SelectItem>
                <SelectItem value="confident">
                  {t("tones.confident")}
                </SelectItem>
                <SelectItem value="playful">{t("tones.playful")}</SelectItem>
                <SelectItem value="direct">{t("tones.direct")}</SelectItem>
                <SelectItem value="persuasive">
                  {t("tones.persuasive")}
                </SelectItem>
                <SelectItem value="neutral">{t("tones.neutral")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{t("behavior.responseLength")}</Label>
            <Select
              value={aiSettings.responseLength}
              onValueChange={(value) =>
                setAiSettings({
                  ...aiSettings,
                  responseLength: value as AiResponseLength,
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="short">{t("length.short")}</SelectItem>
                <SelectItem value="medium">{t("length.medium")}</SelectItem>
                <SelectItem value="long">{t("length.long")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>{t("behavior.useEmojis")}</Label>
              <p className="text-sm text-muted-foreground">
                {t("behavior.useEmojisDescription")}
              </p>
            </div>
            <Switch
              checked={aiSettings.useEmojis}
              onCheckedChange={(checked) =>
                setAiSettings({
                  ...aiSettings,
                  useEmojis: checked,
                })
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>{t("behavior.greetByName")}</Label>
              <p className="text-sm text-muted-foreground">
                {t("behavior.greetByNameDescription")}
              </p>
            </div>
            <Switch
              checked={aiSettings.alwaysGreetByName}
              onCheckedChange={(checked) =>
                setAiSettings({
                  ...aiSettings,
                  alwaysGreetByName: checked,
                })
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>{t("behavior.askForPayment")}</Label>
              <p className="text-sm text-muted-foreground">
                {t("behavior.askForPaymentDescription")}
              </p>
            </div>
            <Switch
              checked={aiSettings.askForPaymentBeforeConfirm}
              onCheckedChange={(checked) =>
                setAiSettings({
                  ...aiSettings,
                  askForPaymentBeforeConfirm: checked,
                })
              }
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
