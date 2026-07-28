"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Bell, Bot, Building2, Globe, Shield, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { updateAdminSettings } from "@/actions/admin";
import { Link } from "@/i18n/navigation";
import type { AdminSettingsPageData } from "@/types/admin";
import { BusinessSettingsPanel } from "./BusinessSettingsPanel";
import { MaintenanceSettingsPanel } from "./MaintenanceSettingsPanel";
import { MiraSettingsPanel } from "./MiraSettingsPanel";
import { NotificationsSettingsPanel } from "./NotificationsSettingsPanel";
import { PlatformSettingsPanel } from "./PlatformSettingsPanel";
import { SecuritySettingsPanel } from "./SecuritySettingsPanel";
import { fadeInUp, staggerContainer, type SettingsTab } from "./shared";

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

      {activeTab === "platform" ? (
        <PlatformSettingsPanel
          isSaving={isSaving}
          saveSettings={saveSettings}
          setSettings={setSettings}
          settings={settings}
        />
      ) : null}

      {activeTab === "mira" ? (
        <MiraSettingsPanel
          isSaving={isSaving}
          saveSettings={saveSettings}
          setSettings={setSettings}
          settings={settings}
        />
      ) : null}

      {activeTab === "business" ? (
        <BusinessSettingsPanel
          isSaving={isSaving}
          saveSettings={saveSettings}
          setSettings={setSettings}
          settings={settings}
        />
      ) : null}

      {activeTab === "notifications" ? (
        <NotificationsSettingsPanel
          isSaving={isSaving}
          saveSettings={saveSettings}
          setSettings={setSettings}
          settings={settings}
        />
      ) : null}

      {activeTab === "security" ? (
        <SecuritySettingsPanel
          isSaving={isSaving}
          saveSettings={saveSettings}
          setSettings={setSettings}
          settings={settings}
        />
      ) : null}

      {activeTab === "maintenance" ? (
        <MaintenanceSettingsPanel
          isSaving={isSaving}
          saveSettings={saveSettings}
          setSettings={setSettings}
          settings={settings}
        />
      ) : null}
    </motion.div>
  );
}
