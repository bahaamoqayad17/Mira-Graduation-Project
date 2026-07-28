import { Save } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  fadeInUp,
  staggerContainer,
  type AdminSettingsPanelProps,
} from "./shared";

export function NotificationsSettingsPanel({
  isSaving,
  saveSettings,
  setSettings,
  settings,
}: AdminSettingsPanelProps) {
  return (
    <motion.div className="grid gap-6 xl:grid-cols-2" variants={staggerContainer}>
      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-medium text-foreground">Admin alerts</h2>
        <div className="mt-5 space-y-4">
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Critical support tickets</p>
              <p className="text-sm text-muted-foreground">
                Email and in-app alert when a critical support ticket is created.
              </p>
            </div>
            <Switch
              checked={settings.notifications.criticalSupportTickets}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  notifications: {
                    ...current.notifications,
                    criticalSupportTickets: checked,
                  },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Failed billing retries</p>
              <p className="text-sm text-muted-foreground">
                Alert finance operators when automatic retries are exhausted.
              </p>
            </div>
            <Switch
              checked={settings.notifications.failedBillingRetries}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  notifications: {
                    ...current.notifications,
                    failedBillingRetries: checked,
                  },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">MIRA degradation threshold</p>
              <p className="text-sm text-muted-foreground">
                Notify operations when AI or messaging health drops below normal.
              </p>
            </div>
            <Switch
              checked={settings.notifications.miraDegradationThreshold}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  notifications: {
                    ...current.notifications,
                    miraDegradationThreshold: checked,
                  },
                }))
              }
            />
          </div>
        </div>
      </motion.div>

      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-medium text-foreground">Routing</h2>
        <div className="mt-5 space-y-5">
          <div className="space-y-2">
            <Label>Support notification email</Label>
            <Input
              value={settings.notifications.supportEmail}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  notifications: { ...current.notifications, supportEmail: event.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Billing notification email</Label>
            <Input
              value={settings.notifications.billingEmail}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  notifications: { ...current.notifications, billingEmail: event.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Security alert email</Label>
            <Input
              value={settings.notifications.securityEmail}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  notifications: { ...current.notifications, securityEmail: event.target.value },
                }))
              }
            />
          </div>
          <Button disabled={isSaving} onClick={() => saveSettings("Notification settings")}>
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
