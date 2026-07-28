"use client";

import { useEffect, useState } from "react";

export type ScriptedConversationItem<TKind extends string> = {
  kind: TKind;
  text: string;
  holdMs?: number;
  typingMs?: number;
  skipTyping?: boolean;
  stepIndex?: number;
};

type UseScriptedConversationLoopOptions<TKind extends string> = {
  items: Array<ScriptedConversationItem<TKind>>;
  startDelay: number;
  loopPause: number;
  getTypingDuration: (
    item: ScriptedConversationItem<TKind>,
    index: number,
  ) => number;
  getHoldDuration?: (
    item: ScriptedConversationItem<TKind>,
    index: number,
  ) => number;
};

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });

export function useScriptedConversationLoop<TKind extends string>({
  items,
  startDelay,
  loopPause,
  getTypingDuration,
  getHoldDuration,
}: UseScriptedConversationLoopOptions<TKind>) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [typingKind, setTypingKind] = useState<TKind | null>(null);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const runLoop = async () => {
      while (!cancelled) {
        setVisibleCount(0);
        setTypingKind(null);
        setActiveStep(0);

        await sleep(startDelay);
        if (cancelled) return;

        for (let index = 0; index < items.length; index += 1) {
          if (cancelled) return;

          const item = items[index];
          setActiveStep(item.stepIndex ?? index);

          if (!item.skipTyping) {
            setTypingKind(item.kind);
            await sleep(getTypingDuration(item, index));
            if (cancelled) return;
            setTypingKind(null);
          }

          setVisibleCount(index + 1);
          await sleep(getHoldDuration?.(item, index) ?? item.holdMs ?? 0);
        }

        await sleep(loopPause);
      }
    };

    void runLoop();

    return () => {
      cancelled = true;
    };
  }, [getHoldDuration, getTypingDuration, items, loopPause, startDelay]);

  return {
    activeStep,
    typingKind,
    visibleCount,
  };
}

type UseLoopingTypewriterOptions = {
  lines: string[];
  enabled: boolean;
  typingSpeed?: number;
  pauseBetweenLines?: number;
  pauseAfterLastLine?: number;
  pauseBeforeRestart?: number;
};

export function useLoopingTypewriter({
  lines,
  enabled,
  typingSpeed = 52,
  pauseBetweenLines = 1200,
  pauseAfterLastLine = 1900,
  pauseBeforeRestart = 520,
}: UseLoopingTypewriterOptions) {
  const [lineIndex, setLineIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [completedLines, setCompletedLines] = useState<string[]>([]);

  useEffect(() => {
    if (!enabled) {
      setLineIndex(0);
      setTyped("");
      setCompletedLines([]);
      return;
    }

    const currentLine = lines[lineIndex] ?? "";
    let timer = window.setTimeout(() => {}, 0);

    if (typed.length < currentLine.length) {
      timer = window.setTimeout(() => {
        setTyped(currentLine.slice(0, typed.length + 1));
      }, typingSpeed);
    } else if (lineIndex < lines.length - 1) {
      timer = window.setTimeout(() => {
        setCompletedLines((current) => [...current, currentLine]);
        setLineIndex((current) => current + 1);
        setTyped("");
      }, pauseBetweenLines);
    } else {
      timer = window.setTimeout(() => {
        setLineIndex(0);
        setTyped("");
        setCompletedLines([]);
      }, pauseAfterLastLine + pauseBeforeRestart);
    }

    return () => window.clearTimeout(timer);
  }, [
    enabled,
    lineIndex,
    lines,
    pauseAfterLastLine,
    pauseBeforeRestart,
    pauseBetweenLines,
    typed,
    typingSpeed,
  ]);

  return {
    completedLines,
    typed,
  };
}
