"use client";

import { useMemo, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  User,
  Mail,
  Phone,
  Camera,
  Lock,
  Bell,
  Save,
  Eye,
  EyeOff,
  File,
} from "lucide-react";
import { toast } from "sonner";
import { changePassword, updateProfile } from "@/actions/auth-actions";
import type { ApiProfile } from "@/types/auth";
import { Textarea } from "@/components/ui/textarea";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

export default function Profile({ data }: { data: ApiProfile }) {
  const t = useTranslations("DashboardProfile");
  const [activeTab, setActiveTab] = useState<
    "profile" | "password" | "notifications"
  >("profile");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSavingProfile, startProfileTransition] = useTransition();
  const [isSavingPassword, startPasswordTransition] = useTransition();

  const [profileData, setProfileData] = useState({
    name: data.user?.name ?? "",
    email: data.user?.email ?? "",
    phone: data.user?.mobile_number ?? "",
    bio: data.user?.bio ?? "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [notifications, setNotifications] = useState({
    emailBookings: true,
    emailMarketing: false,
    smsReminders: true,
    pushNotifications: true,
  });

  const initials = useMemo(
    () => getInitials(profileData.name || t("fallbackUser")),
    [profileData.name, t],
  );

  const tabs = [
    { id: "profile" as const, label: t("tabs.profile"), icon: User },
    { id: "password" as const, label: t("tabs.password"), icon: Lock },
    // { id: "notifications" as const, label: "Notifications", icon: Bell },
  ];

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startProfileTransition(async () => {
      const result = await updateProfile({
        name: profileData.name.trim(),
        bio: profileData.bio.trim(),
      });

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      toast.success(t("toasts.profileUpdated"));
    });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error(t("toasts.passwordsDoNotMatch"));
      return;
    }
    if (passwordData.newPassword.length < 8) {
      toast.error(t("toasts.passwordTooShort"));
      return;
    }

    startPasswordTransition(async () => {
      const result = await changePassword({
        current_password: passwordData.currentPassword,
        new_password: passwordData.newPassword,
      });

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      toast.success(t("toasts.passwordUpdated"));
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    });
  };

  return (
    <motion.div
      className="space-y-8"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp} transition={{ duration: 0.4 }}>
        <h1 className="text-2xl font-medium text-foreground">{t("heading")}</h1>
        <p className="text-muted-foreground mt-1">
          {t("description")}
        </p>
      </motion.div>

      <motion.div
        className="bg-card rounded-xl border border-border overflow-hidden"
        variants={fadeInUp}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="h-24 bg-gradient-to-r from-primary/20 via-accent/10 to-primary/5 relative">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,transparent_0%,hsl(var(--background)/0.1)_50%,transparent_100%)]" />
        </div>
        <div className="px-6 pb-6 -mt-12 relative">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="relative">
              <Avatar className="w-24 h-24 border-4 border-background shadow-lg">
                <AvatarImage src="" alt={profileData.name || t("fallbackUser")} />
                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-xl">
                  {initials || t("fallbackInitial")}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg"
                disabled
              >
                <Camera size={14} />
              </button>
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-medium text-foreground">
                {profileData.name || t("fallbackUser")}
              </h2>
              <p className="text-muted-foreground capitalize">{data.role}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-xs font-medium">
                <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent capitalize">
                  {data.status}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div
        className="flex gap-2 border-b border-border"
        variants={fadeInUp}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all border-b-2 -mb-px ${
              activeTab === tab.id
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </motion.div>

      <motion.div
        variants={fadeInUp}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        {activeTab === "profile" && (
          <form
            onSubmit={handleProfileSubmit}
            className="bg-card rounded-xl border border-border p-6 space-y-6"
          >
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">{t("fields.fullName")}</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="name"
                    value={profileData.name}
                    onChange={(e) =>
                      setProfileData({ ...profileData, name: e.target.value })
                    }
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">{t("fields.email")}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={profileData.email}
                    onChange={(e) =>
                      setProfileData({ ...profileData, email: e.target.value })
                    }
                    className="pl-10"
                    disabled={true}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">{t("fields.phone")}</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="phone"
                  type="tel"
                  value={profileData.phone}
                  onChange={(e) =>
                    setProfileData({ ...profileData, phone: e.target.value })
                  }
                  className="pl-10"
                  disabled={true}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">{t("fields.bio")}</Label>
              <div className="relative">
                <File className="absolute left-3 top-4 w-4 h-4 text-muted-foreground" />
                <Textarea
                  id="bio"
                  value={profileData.bio}
                  onChange={(e) =>
                    setProfileData({ ...profileData, bio: e.target.value })
                  }
                  className="pl-10"
                  rows={4}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={isSavingProfile}
                className="bg-gradient-to-r from-primary to-accent text-primary-foreground hover:opacity-90 transition-opacity"
              >
                <Save className="w-4 h-4 mr-2" />
                {isSavingProfile ? t("actions.saving") : t("actions.saveChanges")}
              </Button>
            </div>
          </form>
        )}

        {activeTab === "password" && (
          <form
            onSubmit={handlePasswordSubmit}
            className="bg-card rounded-xl border border-border p-6 space-y-6"
          >
            <div className="space-y-2">
              <Label htmlFor="currentPassword">
                {t("fields.currentPassword")}
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="currentPassword"
                  type={showCurrentPassword ? "text" : "password"}
                  value={passwordData.currentPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      currentPassword: e.target.value,
                    })
                  }
                  className="pl-10 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrentPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword">{t("fields.newPassword")}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      newPassword: e.target.value,
                    })
                  }
                  className="pl-10 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("passwordHint")}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">
                {t("fields.confirmPassword")}
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      confirmPassword: e.target.value,
                    })
                  }
                  className="pl-10 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={isSavingPassword}
                className="bg-gradient-to-r from-primary to-accent text-primary-foreground hover:opacity-90 transition-opacity"
              >
                <Lock className="w-4 h-4 mr-2" />
                {isSavingPassword ? t("actions.updating") : t("actions.updatePassword")}
              </Button>
            </div>
          </form>
        )}

        {activeTab === "notifications" && (
          <div className="bg-card rounded-xl border border-border p-6 space-y-6">
            <div className="space-y-4">
              <h3 className="font-medium text-foreground">
                {t("notifications.emailTitle")}
              </h3>

              <label className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-secondary/30 transition-colors cursor-pointer">
                <div>
                  <p className="font-medium text-foreground">
                    {t("notifications.bookingUpdates")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("notifications.bookingUpdatesDescription")}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notifications.emailBookings}
                  onChange={(e) =>
                    setNotifications({
                      ...notifications,
                      emailBookings: e.target.checked,
                    })
                  }
                  className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                />
              </label>

              <label className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-secondary/30 transition-colors cursor-pointer">
                <div>
                  <p className="font-medium text-foreground">
                    {t("notifications.marketingEmails")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("notifications.marketingEmailsDescription")}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notifications.emailMarketing}
                  onChange={(e) =>
                    setNotifications({
                      ...notifications,
                      emailMarketing: e.target.checked,
                    })
                  }
                  className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                />
              </label>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-foreground">
                {t("notifications.otherTitle")}
              </h3>

              <label className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-secondary/30 transition-colors cursor-pointer">
                <div>
                  <p className="font-medium text-foreground">
                    {t("notifications.smsReminders")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("notifications.smsRemindersDescription")}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notifications.smsReminders}
                  onChange={(e) =>
                    setNotifications({
                      ...notifications,
                      smsReminders: e.target.checked,
                    })
                  }
                  className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                />
              </label>

              <label className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-secondary/30 transition-colors cursor-pointer">
                <div>
                  <p className="font-medium text-foreground">
                    {t("notifications.pushNotifications")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("notifications.pushNotificationsDescription")}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notifications.pushNotifications}
                  onChange={(e) =>
                    setNotifications({
                      ...notifications,
                      pushNotifications: e.target.checked,
                    })
                  }
                  className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={() => toast.success(t("toasts.notificationsSaved"))}
                className="bg-gradient-to-r from-primary to-accent text-primary-foreground hover:opacity-90 transition-opacity"
              >
                <Save className="w-4 h-4 mr-2" />
                {t("actions.savePreferences")}
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
