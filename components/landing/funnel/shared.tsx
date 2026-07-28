"use client";

import { ArrowRight, ArrowUp, ChevronLeft, Mic, Smile, Video, X } from "lucide-react";
import type { ReactNode } from "react";
import type { PhoneAppearance } from "@/components/landing/iphoneMessageTheme";
import Logo from "@/components/Logo";

const PHONE_KEYBOARD_LAYOUTS = {
  latin: {
    rows: [
      ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
      ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
      ["Z", "X", "C", "V", "B", "N", "M"],
    ],
    spaceLabel: "space",
  },
  arabic: {
    rows: [
      ["ض", "ص", "ث", "ق", "ف", "غ", "ع", "ه", "خ", "ح"],
      ["ش", "س", "ي", "ب", "ل", "ا", "ت", "ن", "م"],
      ["ر", "ى", "ة", "و", "ز", "ك", "د"],
    ],
    spaceLabel: "مسافة",
  },
} as const;

const getKeyboardVariant = (locale: string) =>
  locale === "ar" ? "arabic" : "latin";

export const getPressedKeyId = (character: string) => {
  if (character === " ") return "space";
  if (character === "\n") return "return";
  const normalized = character
    .trim()
    .replace(/[؟،؛]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toUpperCase();
  return normalized || null;
};

export const getPhoneAppearance = (theme?: string): PhoneAppearance =>
  theme === "dark" ? "dark" : "light";

export const fillTemplate = (
  template: string,
  values: Record<string, string | number>,
) => template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

export const PHONE_UI_THEMES = {
  light: {
    screenBackground:
      "linear-gradient(180deg,#f4f4f5 0%,#f8f8f8 38%,#fbfbfb 100%)",
    chromeTextClass: "text-white",
    chromeSecondaryClass: "text-white/85",
    chromeButtonClass:
      "bg-white/80 text-[#111827] shadow-[0_8px_24px_rgba(0,0,0,0.18)]",
    chromeAvatarFrameClass:
      "border-white/35 bg-white/42 shadow-[0_8px_24px_rgba(0,0,0,0.18)]",
    chromeChipClass:
      "bg-white/78 text-[#111827] shadow-[0_8px_20px_rgba(0,0,0,0.14)]",
    chromeSubtitleClass: "text-[#111827]/65",
    frostBackground:
      "linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.42) 42%, rgba(255,255,255,0.14) 74%, rgba(255,255,255,0) 100%)",
    keyboardShellClass: "border-black/5 bg-[#d1d2d8]",
    keyboardSuggestionClass: "text-[#f8fafc]/70",
    keyboardPrimaryKeyClass: "bg-white text-[#111827]",
    keyboardAltKeyClass: "bg-[#f3f4f6] text-[#111827]",
    keyboardPressedKeyClass: "bg-[#f8f8fa] text-[#111827]",
    keyboardPopupClass:
      "bg-white text-[#111827] shadow-[0_8px_16px_rgba(0,0,0,0.16)]",
    composerPlusClass:
      "bg-white/92 text-[#111827] shadow-[0_6px_14px_rgba(0,0,0,0.08)]",
    composerShellClass:
      "border-black/5 bg-white/95 shadow-[0_8px_18px_rgba(0,0,0,0.05)]",
    composerLabelBorder: "#d9d9de",
    composerLabelColor: "#a1a1aa",
    composerTextColor: "#111827",
    composerCursorColor: "rgba(17, 24, 39, 0.45)",
    composerPlaceholderColor: "#8e8e93",
    composerIconColor: "#8e8e93",
    deliveredColor: "#8e8e93",
    confirmedCardClass: "border-emerald-500/20 bg-emerald-500/10",
    confirmedIconClass: "bg-emerald-500/15 text-emerald-600",
    confirmedTitleClass: "text-emerald-950",
    confirmedMetaClass: "text-emerald-950/60",
  },
  dark: {
    screenBackground:
      "linear-gradient(180deg,#131923 0%,#0d121a 40%,#090d14 100%)",
    chromeTextClass: "text-white",
    chromeSecondaryClass: "text-white/75",
    chromeButtonClass:
      "border border-white/10 bg-[#1a2130]/80 text-white/90 shadow-[0_10px_28px_rgba(0,0,0,0.32)]",
    chromeAvatarFrameClass:
      "border-white/15 bg-[#1b2230]/72 shadow-[0_10px_26px_rgba(0,0,0,0.34)]",
    chromeChipClass:
      "border border-white/10 bg-[#141b27]/78 text-white shadow-[0_10px_26px_rgba(0,0,0,0.32)]",
    chromeSubtitleClass: "text-white/58",
    frostBackground:
      "linear-gradient(180deg, rgba(10,14,20,0.82) 0%, rgba(12,17,25,0.56) 42%, rgba(12,17,25,0.16) 74%, rgba(12,17,25,0) 100%)",
    keyboardShellClass: "border-white/8 bg-[#1b1f29]",
    keyboardSuggestionClass: "text-white/38",
    keyboardPrimaryKeyClass: "bg-[#2b3240] text-white",
    keyboardAltKeyClass: "bg-[#3a4251] text-white",
    keyboardPressedKeyClass: "bg-[#f8fafc] text-[#111827]",
    keyboardPopupClass:
      "bg-[#f8fafc] text-[#111827] shadow-[0_10px_22px_rgba(0,0,0,0.42)]",
    composerPlusClass:
      "bg-[#1a2230]/95 text-white/90 shadow-[0_10px_24px_rgba(0,0,0,0.3)]",
    composerShellClass:
      "border-white/10 bg-[#151c27]/94 shadow-[0_14px_30px_rgba(0,0,0,0.3)]",
    composerLabelBorder: "rgba(255,255,255,0.1)",
    composerLabelColor: "rgba(255,255,255,0.4)",
    composerTextColor: "#F8FAFC",
    composerCursorColor: "rgba(248, 250, 252, 0.55)",
    composerPlaceholderColor: "#8f98ab",
    composerIconColor: "#94a3b8",
    deliveredColor: "#8f98ab",
    confirmedCardClass: "border-emerald-400/25 bg-emerald-500/10",
    confirmedIconClass: "bg-emerald-500/15 text-emerald-300",
    confirmedTitleClass: "text-white",
    confirmedMetaClass: "text-white/65",
  },
} as const satisfies Record<PhoneAppearance, Record<string, string>>;

export function PhoneFloatingChrome({
  title,
  subtitle,
  appearance,
}: {
  title: string;
  subtitle: string;
  appearance: PhoneAppearance;
}) {
  const uiTheme = PHONE_UI_THEMES[appearance];

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-0 z-20 px-4 pb-2 pt-2 ${uiTheme.chromeTextClass}`}
    >
      <div className="flex items-center justify-between text-[11px] font-medium">
        <div className="flex items-center gap-1.5">
          <span>1:53</span>
          <span className="h-1.5 w-1.5 rounded-full bg-white/85" />
        </div>
        <div className={`flex items-center gap-1.5 ${uiTheme.chromeSecondaryClass}`}>
          <span className="h-2.5 w-2.5 rounded-full border border-white/75" />
          <span className="h-2.5 w-4 rounded-sm border border-white/75" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/85" />
        </div>
      </div>

      <div className="mt-6 flex items-start justify-between">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur ${uiTheme.chromeButtonClass}`}
        >
          <ChevronLeft className="h-4 w-4" />
        </div>

        <div className="flex flex-col items-center">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full backdrop-blur ${uiTheme.chromeAvatarFrameClass}`}
          >
            <Logo size={34} className="h-[34px] w-[34px]" />
          </div>
          <div
            className={`mt-1 rounded-full px-3 py-1 text-center text-[11px] font-medium backdrop-blur ${uiTheme.chromeChipClass}`}
          >
            <div>{title}</div>
            <div className={`text-[10px] font-normal ${uiTheme.chromeSubtitleClass}`}>
              {subtitle}
            </div>
          </div>
        </div>

        <div
          className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur ${uiTheme.chromeButtonClass}`}
        >
          <Video className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}

export function PhoneTopFrost({ appearance }: { appearance: PhoneAppearance }) {
  const uiTheme = PHONE_UI_THEMES[appearance];

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-[11] h-[94px] backdrop-blur-[12px]"
      style={{ background: uiTheme.frostBackground }}
    />
  );
}

export function AnimatedPhoneKeyboard({
  activeKey,
  appearance,
  locale,
}: {
  activeKey: string | null;
  appearance: PhoneAppearance;
  locale: string;
}) {
  const uiTheme = PHONE_UI_THEMES[appearance];
  const keyboard = PHONE_KEYBOARD_LAYOUTS[getKeyboardVariant(locale)];
  const topRows = keyboard.rows.slice(0, 2);
  const bottomLetterRow = keyboard.rows[2];
  const isArabic = locale === "ar";

  return (
    <div
      className={`h-[210px] shrink-0 overflow-hidden border-t sm:h-[230px] ${uiTheme.keyboardShellClass}`}
    >
      <div className="space-y-[5px] px-2 pb-7 pt-5 sm:px-2.5">
        {topRows.map((row, rowIndex) => (
          <div
            key={row.join("")}
            className={`flex justify-center gap-[5px] ${rowIndex === 1 ? "px-4 sm:px-5" : ""}`}
          >
            {row.map((key) => {
              const isPressed = activeKey === key;
              return (
                <div key={key} className="relative flex flex-1 justify-center">
                  <span
                    className={`relative flex h-8 min-w-[20px] w-full items-center justify-center rounded-[8px] px-1 text-[12px] font-medium lowercase shadow-[0_1px_0_rgba(0,0,0,0.12)] transition-all duration-100 sm:h-9 sm:min-w-[22px] sm:text-[16px] ${
                      isPressed
                        ? uiTheme.keyboardPressedKeyClass
                        : uiTheme.keyboardPrimaryKeyClass
                    }`}
                  >
                    {isArabic ? key : key.toLowerCase()}
                  </span>
                  {isPressed ? (
                    <span
                      className={`pointer-events-none absolute -top-8 z-10 flex h-10 min-w-[34px] items-start justify-center rounded-b-[12px] rounded-t-[10px] px-2 pt-1 text-[24px] font-normal lowercase after:absolute after:-bottom-1 after:left-1/2 after:h-3 after:w-3 after:-translate-x-1/2 after:rotate-45 after:bg-[var(--popup-tail)] after:content-[''] ${uiTheme.keyboardPopupClass}`}
                      style={{
                        ["--popup-tail" as string]:
                          appearance === "dark" ? "#f8fafc" : "#ffffff",
                      }}
                    >
                      {isArabic ? key : key.toLowerCase()}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}

        <div className="flex justify-center gap-[5px] px-1.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] shadow-[0_1px_0_rgba(0,0,0,0.12)] sm:h-9 sm:w-9 ${uiTheme.keyboardAltKeyClass}`}
          >
            <ArrowUp className="h-4 w-4" />
          </span>
          {bottomLetterRow.map((key) => {
            const isPressed = activeKey === key;
            return (
              <div key={key} className="relative flex flex-1 justify-center">
                <span
                  className={`relative flex h-8 min-w-[20px] w-full items-center justify-center rounded-[8px] px-1 text-[12px] font-medium lowercase shadow-[0_1px_0_rgba(0,0,0,0.12)] transition-all duration-100 sm:h-9 sm:min-w-[22px] sm:text-[16px] ${
                    isPressed
                      ? uiTheme.keyboardPressedKeyClass
                      : uiTheme.keyboardPrimaryKeyClass
                  }`}
                >
                  {isArabic ? key : key.toLowerCase()}
                </span>
                {isPressed ? (
                  <span
                    className={`pointer-events-none absolute -top-8 z-10 flex h-10 min-w-[34px] items-start justify-center rounded-b-[12px] rounded-t-[10px] px-2 pt-1 text-[24px] font-normal lowercase after:absolute after:-bottom-1 after:left-1/2 after:h-3 after:w-3 after:-translate-x-1/2 after:rotate-45 after:bg-[var(--popup-tail)] after:content-[''] ${uiTheme.keyboardPopupClass}`}
                    style={{
                      ["--popup-tail" as string]:
                        appearance === "dark" ? "#f8fafc" : "#ffffff",
                    }}
                  >
                    {isArabic ? key : key.toLowerCase()}
                  </span>
                ) : null}
              </div>
            );
          })}
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] shadow-[0_1px_0_rgba(0,0,0,0.12)] sm:h-9 sm:w-9 ${uiTheme.keyboardAltKeyClass}`}
          >
            <X className="h-4 w-4" />
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`flex h-8 w-12 items-center justify-center rounded-[8px] text-[11px] font-medium shadow-[0_1px_0_rgba(0,0,0,0.12)] sm:h-9 sm:w-14 sm:text-[12px] ${uiTheme.keyboardAltKeyClass}`}
          >
            123
          </span>
          <span
            className={`flex h-8 flex-1 items-center justify-center rounded-[8px] text-[12px] font-medium shadow-[0_1px_0_rgba(0,0,0,0.12)] transition-all duration-100 sm:h-9 sm:text-[13px] ${
              activeKey === "space"
                ? uiTheme.keyboardPressedKeyClass
                : uiTheme.keyboardPrimaryKeyClass
            }`}
          >
            {keyboard.spaceLabel}
          </span>
          <span
            className={`flex h-8 w-14 items-center justify-center rounded-[8px] px-1 text-[11px] font-medium shadow-[0_1px_0_rgba(0,0,0,0.12)] transition-all duration-100 sm:h-9 sm:w-16 sm:text-[12px] ${
              activeKey === "return"
                ? uiTheme.keyboardPressedKeyClass
                : uiTheme.keyboardAltKeyClass
            }`}
          >
            <ArrowRight className="h-4 w-4 rotate-180" />
          </span>
        </div>

        <div
          className={`flex items-center justify-between px-1 pt-0.5 ${
            appearance === "dark" ? "text-white/80" : "text-[#111827]"
          }`}
        >
          <Smile className="h-5 w-5 opacity-80" />
          <Mic className="h-5 w-5 opacity-80" />
        </div>
      </div>
    </div>
  );
}

export const fadeInUp = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.45, ease: "easeOut" },
} as const;

export const FOCUSED_IN_VIEW = {
  once: false,
  amount: 0.72,
} as const;
