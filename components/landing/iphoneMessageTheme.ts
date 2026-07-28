export type PhoneAppearance = "light" | "dark";

export const IPHONE_MESSAGE_THEMES = {
  light: {
    sentBubble: {
      background: "#34C759",
      color: "#FFFFFF",
    },
    receivedBubble: {
      background: "#F2F2F7",
      color: "#111827",
      borderColor: "rgba(17, 24, 39, 0.08)",
    },
    typingBubble: {
      background: "#F2F2F7",
      borderColor: "rgba(17, 24, 39, 0.08)",
    },
    typingDot: "#8E8E93",
    sendButton: "#34C759",
  },
  dark: {
    sentBubble: {
      background: "#34C759",
      color: "#FFFFFF",
    },
    receivedBubble: {
      background: "#1C2330",
      color: "#F8FAFC",
      borderColor: "rgba(255, 255, 255, 0.08)",
    },
    typingBubble: {
      background: "#1C2330",
      borderColor: "rgba(255, 255, 255, 0.08)",
    },
    typingDot: "#A1A1AA",
    sendButton: "#34C759",
  },
} as const satisfies Record<
  PhoneAppearance,
  {
    sentBubble: { background: string; color: string };
    receivedBubble: {
      background: string;
      color: string;
      borderColor: string;
    };
    typingBubble: { background: string; borderColor: string };
    typingDot: string;
    sendButton: string;
  }
>;

export const IPHONE_MESSAGE_THEME = IPHONE_MESSAGE_THEMES.light;
