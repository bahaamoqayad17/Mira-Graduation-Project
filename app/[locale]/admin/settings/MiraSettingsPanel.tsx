import { Save } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  fadeInUp,
  staggerContainer,
  type AdminSettingsPanelProps,
} from "./shared";

export function MiraSettingsPanel({
  isSaving,
  saveSettings,
  setSettings,
  settings,
}: AdminSettingsPanelProps) {
  return (
    <motion.div
      className="grid gap-6 xl:grid-cols-[1fr_0.9fr]"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-medium text-foreground">Global MIRA defaults</h2>
        <div className="mt-5 space-y-5">
          <div className="space-y-2">
            <Label>Default model</Label>
            <Input
              value={settings.mira.primaryModel}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  mira: { ...current.mira, primaryModel: event.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Fallback model</Label>
            <Input
              value={settings.mira.fallbackModel}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  mira: { ...current.mira, fallbackModel: event.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Default tone</Label>
            <Input
              value={settings.mira.defaultTone}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  mira: { ...current.mira, defaultTone: event.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Escalation threshold (%)</Label>
            <Input
              type="number"
              value={String(settings.mira.escalationThresholdPercent)}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  mira: {
                    ...current.mira,
                    escalationThresholdPercent: Number(event.target.value || 0),
                  },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>System prompt baseline</Label>
            <Textarea
              rows={6}
              value={settings.mira.systemPromptBaseline}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  mira: { ...current.mira, systemPromptBaseline: event.target.value },
                }))
              }
            />
          </div>
        </div>
      </motion.div>

      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-medium text-foreground">Rollout controls</h2>
        <div className="mt-5 space-y-4">
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Use fallback model automatically</p>
              <p className="text-sm text-muted-foreground">
                Shift conversations to the fallback model when cost, latency, or errors cross thresholds.
              </p>
            </div>
            <Switch
              checked={settings.mira.useFallbackModelAutomatically}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  mira: { ...current.mira, useFallbackModelAutomatically: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Allow emoji usage in defaults</p>
              <p className="text-sm text-muted-foreground">
                Keep the base assistant expressive for friendlier businesses.
              </p>
            </div>
            <Switch
              checked={settings.mira.allowEmojiUsage}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  mira: { ...current.mira, allowEmojiUsage: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Log prompt diffs to audit</p>
              <p className="text-sm text-muted-foreground">
                Store before and after prompt changes for admin review.
              </p>
            </div>
            <Switch
              checked={settings.mira.logPromptDiffs}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  mira: { ...current.mira, logPromptDiffs: checked },
                }))
              }
            />
          </div>
          <Button disabled={isSaving} onClick={() => saveSettings("MIRA defaults")}>
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
