import { Save } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  fadeInUp,
  staggerContainer,
  type AdminSettingsPanelProps,
} from "./shared";

export function PlatformSettingsPanel({
  isSaving,
  saveSettings,
  setSettings,
  settings,
}: AdminSettingsPanelProps) {
  return (
    <motion.div className="grid gap-6 xl:grid-cols-2" variants={staggerContainer}>
      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-medium text-foreground">Platform defaults</h2>
        <div className="mt-5 space-y-5">
          <div className="space-y-2">
            <Label>Default locale</Label>
            <Select
              value={settings.platform.defaultLocale}
              onValueChange={(value) =>
                setSettings((current) => ({
                  ...current,
                  platform: { ...current.platform, defaultLocale: value },
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="ar">Arabic</SelectItem>
                <SelectItem value="es">Spanish</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Support email</Label>
            <Input
              value={settings.platform.supportEmail}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  platform: { ...current.platform, supportEmail: event.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Default timezone</Label>
            <Input
              value={settings.platform.defaultTimezone}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  platform: { ...current.platform, defaultTimezone: event.target.value },
                }))
              }
            />
          </div>
          <Button disabled={isSaving} onClick={() => saveSettings("Platform defaults")}>
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </motion.div>

      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-medium text-foreground">Operational visibility</h2>
        <div className="mt-5 space-y-4">
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Signup enabled</p>
              <p className="text-sm text-muted-foreground">
                Allow new businesses to create accounts from the marketing funnel.
              </p>
            </div>
            <Switch
              checked={settings.platform.signupEnabled}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  platform: { ...current.platform, signupEnabled: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Admin search indexing</p>
              <p className="text-sm text-muted-foreground">
                Keep global search results warm for faster operator lookups.
              </p>
            </div>
            <Switch
              checked={settings.platform.adminSearchIndexing}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  platform: { ...current.platform, adminSearchIndexing: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Telemetry collection</p>
              <p className="text-sm text-muted-foreground">
                Capture AI, messaging, and billing event analytics for admin dashboards.
              </p>
            </div>
            <Switch
              checked={settings.platform.telemetryCollection}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  platform: { ...current.platform, telemetryCollection: checked },
                }))
              }
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
