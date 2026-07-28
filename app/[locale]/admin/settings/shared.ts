import type { Dispatch, SetStateAction } from "react";
import type { AdminSettingsPageData } from "@/types/admin";

export const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

export const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export type SettingsTab =
  | "platform"
  | "mira"
  | "business"
  | "notifications"
  | "security"
  | "maintenance";

export type AdminSettingsStateSetter = Dispatch<
  SetStateAction<AdminSettingsPageData>
>;

export type AdminSettingsPanelProps = {
  isSaving: boolean;
  saveSettings: (label: string) => void;
  setSettings: AdminSettingsStateSetter;
  settings: AdminSettingsPageData;
};
