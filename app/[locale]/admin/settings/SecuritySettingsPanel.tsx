import { Lock, Save } from "lucide-react";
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

export function SecuritySettingsPanel({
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
        <h2 className="font-medium text-foreground">Security controls</h2>
        <div className="mt-5 space-y-4">
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Require MFA for admins</p>
              <p className="text-sm text-muted-foreground">
                Block admin access unless two-factor authentication is enabled.
              </p>
            </div>
            <Switch
              checked={settings.security.requireMfaForAdmins}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  security: { ...current.security, requireMfaForAdmins: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Lock account after repeated failures</p>
              <p className="text-sm text-muted-foreground">
                Temporarily lock suspicious admin sessions after too many attempts.
              </p>
            </div>
            <Switch
              checked={settings.security.lockAfterRepeatedFailures}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  security: { ...current.security, lockAfterRepeatedFailures: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Audit all settings mutations</p>
              <p className="text-sm text-muted-foreground">
                Store before and after payloads for settings changes.
              </p>
            </div>
            <Switch
              checked={settings.security.auditAllSettingsMutations}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  security: { ...current.security, auditAllSettingsMutations: checked },
                }))
              }
            />
          </div>
        </div>
      </motion.div>

      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-primary" />
          <h2 className="font-medium text-foreground">Session policy</h2>
        </div>
        <div className="mt-5 space-y-5">
          <div className="space-y-2">
            <Label>Session duration (hours)</Label>
            <Input
              type="number"
              value={String(settings.security.sessionDurationHours)}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  security: {
                    ...current.security,
                    sessionDurationHours: Number(event.target.value || 0),
                  },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Max failed login attempts</Label>
            <Input
              type="number"
              value={String(settings.security.maxFailedLoginAttempts)}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  security: {
                    ...current.security,
                    maxFailedLoginAttempts: Number(event.target.value || 0),
                  },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Allowed admin domains</Label>
            <Textarea
              rows={4}
              value={settings.security.allowedAdminDomains.join("\n")}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  security: {
                    ...current.security,
                    allowedAdminDomains: event.target.value
                      .split("\n")
                      .map((value) => value.trim())
                      .filter(Boolean),
                  },
                }))
              }
            />
          </div>
          <Button disabled={isSaving} onClick={() => saveSettings("Security settings")}>
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
