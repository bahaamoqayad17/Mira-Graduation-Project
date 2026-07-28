"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { useLoopingTypewriter } from "@/components/landing/use-scripted-conversation-loop";
import { FOCUSED_IN_VIEW } from "./shared";
import type { StoryTransition as StoryTransitionType } from "./types";

export default function StoryTypingTransition({
  sentences,
}: StoryTransitionType) {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, FOCUSED_IN_VIEW);
  const { completedLines, typed } = useLoopingTypewriter({
    lines: sentences,
    enabled: isInView,
    typingSpeed: 54,
    pauseBetweenLines: 1100,
    pauseAfterLastLine: 1900,
    pauseBeforeRestart: 520,
  });

  return (
    <motion.section
      ref={sectionRef}
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.72 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative py-14 sm:py-18"
    >
      <div className="container mx-auto px-6">
        <div className="mx-auto max-w-4xl px-4 py-6 text-center">
          <div className="mx-auto min-h-[6.5rem] max-w-[34rem] space-y-3 sm:min-h-[7.5rem] sm:max-w-[38rem]">
            {completedLines.map((sentence) => (
              <p
                key={sentence}
                className="mx-auto max-w-[32rem] text-xl leading-relaxed text-foreground/90 sm:max-w-[36rem] sm:text-2xl"
              >
                {sentence}
              </p>
            ))}
            <p className="mx-auto max-w-[32rem] text-xl leading-relaxed text-foreground/90 sm:max-w-[36rem] sm:text-2xl">
              {typed}
              <span className="ms-1 inline-block h-[1.1em] w-px animate-pulse bg-foreground/55 align-[-0.15em]" />
            </p>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
