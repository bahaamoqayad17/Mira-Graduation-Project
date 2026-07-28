"use client";

export type CtaKey = "text" | "setup" | "explore";

export type PhoneMessage = {
  sender: "client" | "mira";
  name: string;
  text: string;
};

export type CarouselStat = {
  value: string;
  label: string;
};

export type StorySection = {
  eyebrow: string;
  title: string;
  body: string[];
  stats: CarouselStat[];
  busyDemo?: {
    activityLabel: string;
    phoneLabel: string;
    liveLabel: string;
    supportingCopy: string;
    confirmedLabel: string;
    scenes: Array<{
      title: string;
      subtitle: string;
    }>;
    messages: PhoneMessage[];
  };
  revenueCard?: {
    title: string;
    rows: Array<{
      label: string;
      value?: string;
    }>;
  };
  conclusion?: string[];
  waitlistDemo?: {
    intro: string[];
    time: string;
    notifyLabel: string;
    acceptedBy: string;
    acceptedMessage: string;
    supportingCopy: string[];
    interestedGuests: string[];
  };
};

export type TextMiraPrompt = {
  title: string;
  prompt: string;
};

export type StoryTransition = {
  sentences: string[];
};
