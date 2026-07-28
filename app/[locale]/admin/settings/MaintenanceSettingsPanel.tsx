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

export function MaintenanceSettingsPanel({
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
        <h2 className="font-medium text-foreground">Maintenance banner</h2>
        <div className="mt-5 space-y-5">
          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Enable banner</p>
              <p className="text-sm text-muted-foreground">
                Show a maintenance warning across dashboard surfaces.
              </p>
            </div>
            <Switch
              checked={settings.maintenance.bannerEnabled}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  maintenance: { ...current.maintenance, bannerEnabled: checked },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Banner message</Label>
            <Textarea
              rows={4}
              value={settings.maintenance.bannerMessage}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  maintenance: { ...current.maintenance, bannerMessage: event.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Status page URL</Label>
            <Input
              value={settings.maintenance.statusPageUrl}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  maintenance: { ...current.maintenance, statusPageUrl: event.target.value },
                }))
              }
            />
          </div>
          <Button disabled={isSaving} onClick={() => saveSettings("Maintenance settings")}>
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </motion.div>

      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-medium text-foreground">Emergency controls</h2>
        <div className="mt-5 space-y-4">
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Read-only dashboard mode</p>
              <p className="text-sm text-muted-foreground">
                Freeze business dashboard mutations during incident response.
              </p>
            </div>
            <Switch
              checked={settings.maintenance.readOnlyDashboardMode}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  maintenance: { ...current.maintenance, readOnlyDashboardMode: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Pause outbound messaging</p>
              <p className="text-sm text-muted-foreground">
                Prevent new outbound SMS while provider issues are being investigated.
              </p>
            </div>
            <Switch
              checked={settings.maintenance.pauseOutboundMessaging}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  maintenance: { ...current.maintenance, pauseOutboundMessaging: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Pause setup activations</p>
              <p className="text-sm text-muted-foreground">
                Stop new business activations if billing or onboarding infrastructure is unstable.
              </p>
            </div>
            <Switch
              checked={settings.maintenance.pauseSetupActivations}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  maintenance: { ...current.maintenance, pauseSetupActivations: checked },
                }))
              }
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
