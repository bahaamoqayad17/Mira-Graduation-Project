"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Bot,
  Building2,
  Globe,
  Lock,
  Save,
  Shield,
  Wrench,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { updateAdminSettings } from "@/actions/admin";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { AdminSettingsPageData } from "@/types/admin";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

type SettingsTab =
  | "platform"
  | "mira"
  | "business"
  | "notifications"
  | "security"
  | "maintenance";

export default function AdminSettingsClient({
  initialData,
}: {
  initialData: AdminSettingsPageData;
}) {
  const t = useTranslations("AdminSettings");
  const router = useRouter();
  const [isSaving, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<SettingsTab>("platform");
  const [settings, setSettings] = useState<AdminSettingsPageData>(initialData);

  const saveSettings = (label: string) => {
    startTransition(async () => {
      const result = await updateAdminSettings(settings);

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      toast.success(`${label} saved`);
      router.refresh();
    });
  };

  const tabs = [
    { id: "platform", label: "Platform", icon: Globe },
    { id: "mira", label: "Mira Defaults", icon: Bot },
    { id: "business", label: "Business Defaults", icon: Building2 },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Shield },
    { id: "maintenance", label: "Maintenance", icon: Wrench },
  ] as const;

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp}>
        <h1 className="text-2xl font-medium text-foreground">{t("title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
      </motion.div>

      <motion.div
        className="grid gap-3 md:grid-cols-2 xl:grid-cols-3"
        variants={staggerContainer}
      >
        {[
          { label: "Feature Flags", href: "/admin/settings/feature-flags" },
          { label: "Plans", href: "/admin/settings/plans" },
          { label: "AI Defaults", href: "/admin/settings/ai" },
          { label: "Templates", href: "/admin/settings/templates" },
          { label: "Integrations", href: "/admin/settings/integrations" },
          { label: "Admin Users", href: "/admin/settings/admin-users" },
        ].map((item) => (
          <motion.div key={item.href} variants={fadeInUp}>
            <Link
              href={item.href}
              className="block rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30 hover:bg-secondary/20"
            >
              <p className="font-medium text-foreground">{item.label}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Open the dedicated control surface.
              </p>
            </Link>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        variants={fadeInUp}
        className="rounded-xl border border-border bg-card p-4"
      >
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </motion.div>

      {activeTab === "platform" && (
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
      )}

      {activeTab === "mira" && (
        <motion.div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]" variants={staggerContainer}>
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
      )}

      {activeTab === "business" && (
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
      )}

      {activeTab === "notifications" && (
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
      )}

      {activeTab === "security" && (
        <motion.div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]" variants={staggerContainer}>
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
      )}

      {activeTab === "maintenance" && (
        <motion.div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]" variants={staggerContainer}>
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
      )}
    </motion.div>
  );
}

