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
import { Textarea } from "@/components/ui/textarea";
import {
  fadeInUp,
  staggerContainer,
  type AdminSettingsPanelProps,
} from "./shared";

export function BusinessSettingsPanel({
  isSaving,
  saveSettings,
  setSettings,
  settings,
}: AdminSettingsPanelProps) {
  return (
    <motion.div className="grid gap-6 xl:grid-cols-2" variants={staggerContainer}>
      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-medium text-foreground">New business defaults</h2>
        <div className="mt-5 space-y-5">
          <div className="space-y-2">
            <Label>Default business status</Label>
            <Select
              value={settings.business.defaultBusinessStatus}
              onValueChange={(value) =>
                setSettings((current) => ({
                  ...current,
                  business: { ...current.business, defaultBusinessStatus: value },
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="setup">Setup</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="trial">Trial</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Trial length (days)</Label>
            <Input
              type="number"
              value={String(settings.business.trialLengthDays)}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  business: {
                    ...current.business,
                    trialLengthDays: Number(event.target.value || 0),
                  },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Default subscription copy</Label>
            <Input
              value={settings.business.defaultSubscriptionCopy}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  business: {
                    ...current.business,
                    defaultSubscriptionCopy: event.target.value,
                  },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Post-activation checklist note</Label>
            <Textarea
              rows={5}
              value={settings.business.postActivationChecklistNote}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  business: {
                    ...current.business,
                    postActivationChecklistNote: event.target.value,
                  },
                }))
              }
            />
          </div>
          <Button disabled={isSaving} onClick={() => saveSettings("Business defaults")}>
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </motion.div>

      <motion.div variants={fadeInUp} className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-medium text-foreground">Default business controls</h2>
        <div className="mt-5 space-y-4">
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Require saved payment method before activation</p>
              <p className="text-sm text-muted-foreground">
                Do not activate a business until Stripe has a valid default payment method.
              </p>
            </div>
            <Switch
              checked={settings.business.requireSavedPaymentMethod}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  business: { ...current.business, requireSavedPaymentMethod: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Require at least one provider for live booking</p>
              <p className="text-sm text-muted-foreground">
                Keep live booking disabled until provider seats are configured.
              </p>
            </div>
            <Switch
              checked={settings.business.requireProviderForLiveBooking}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  business: { ...current.business, requireProviderForLiveBooking: checked },
                }))
              }
            />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="font-medium text-foreground">Allow dashboard access during setup</p>
              <p className="text-sm text-muted-foreground">
                Let owners enter the dashboard while their operational setup remains incomplete.
              </p>
            </div>
            <Switch
              checked={settings.business.allowDashboardAccessDuringSetup}
              onCheckedChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  business: { ...current.business, allowDashboardAccessDuringSetup: checked },
                }))
              }
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
