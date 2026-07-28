"use client";

import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { ActionPath, CostMetric } from "@/components/landing/explore-mira/shared";

export function ExploreNumbersModeToggle({
  mode,
  options,
  onChange,
}: {
  mode: "provider" | "business";
  options: Array<{ key: "provider" | "business"; label: string }>;
  onChange: (mode: "provider" | "business") => void;
}) {
  return (
    <div className="inline-flex self-start rounded-full border border-border bg-background/60 p-1 sm:self-auto">
      {options.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onChange(item.key)}
          className={`rounded-full px-3 py-2 text-sm transition-all sm:px-4 ${
            mode === item.key
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function ExploreNumbersMetricGrid({
  mode,
  activeCard,
  activeStep,
}: {
  mode: "provider" | "business";
  activeCard: CostMetric[];
  activeStep: number;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {activeCard.slice(0, -1).map((item, index) => (
        <motion.div
          key={`${mode}-${item.label}`}
          layout
          initial={false}
          animate={{ opacity: index <= activeStep ? 1 : 0.35 }}
          className="rounded-md border border-border/60 bg-background/55 px-3 py-3 sm:px-4"
        >
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground sm:text-xs sm:tracking-[0.14em]">
            {item.label}
          </p>
          <p className="mt-2 text-xl font-semibold text-foreground sm:text-lg">
            {item.value}
          </p>
        </motion.div>
      ))}
    </div>
  );
}

export function ExploreNumbersHighlightCard({
  label,
  value,
}: {
  label?: string;
  value?: string;
}) {
  return (
    <motion.div
      layout
      className="mt-4 rounded-lg border border-primary/25 bg-primary/10 px-4 py-5 sm:px-5"
    >
      <p className="text-[11px] uppercase tracking-[0.14em] text-primary sm:text-xs sm:tracking-[0.18em]">
        {label}
      </p>
      <p className="mt-3 text-[2rem] font-semibold leading-none text-foreground sm:text-4xl">
        {value}
      </p>
    </motion.div>
  );
}

export function ExploreIntelligenceOpportunityCard({
  title,
  headline,
  points,
}: {
  title: string;
  headline: string;
  points: string[];
}) {
  return (
    <div className="mt-5 rounded-lg border border-primary/25 bg-primary/10 p-5">
      <p className="text-sm font-medium text-primary">{title}</p>
      <h3 className="mt-2 text-3xl font-semibold leading-tight text-foreground">
        {headline}
      </h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {points.map((point) => (
          <div
            key={point}
            className="rounded-md border border-border/60 bg-background/55 px-4 py-3 text-sm text-muted-foreground"
          >
            {point}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ExploreIntelligenceRecommendationCard({
  title,
  headline,
  description,
}: {
  title: string;
  headline: string;
  description: string;
}) {
  return (
    <div className="mt-5 rounded-lg border border-border/60 bg-background/55 p-5">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-2 text-lg font-medium leading-relaxed text-foreground">
        {headline}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

export function ExploreIntelligenceActionPaths({
  title,
  actionPaths,
  expandedPath,
  onToggle,
  openLabel,
  hideLabel,
  whatToDoLabel,
  suggestedMessageLabel,
}: {
  title: string;
  actionPaths: ActionPath[];
  expandedPath: number;
  onToggle: (index: number, open: boolean) => void;
  openLabel: string;
  hideLabel: string;
  whatToDoLabel: string;
  suggestedMessageLabel: string;
}) {
  return (
    <div className="mt-5">
      <p className="mb-3 text-sm font-medium text-foreground">{title}</p>
      <div className="space-y-3">
        {actionPaths.map((path, index) => {
          const open = expandedPath === index;
          return (
            <div
              key={path.title}
              className="rounded-lg border border-border/60 bg-background/50"
            >
              <button
                type="button"
                onClick={() => onToggle(index, open)}
                className="flex w-full items-start justify-between gap-4 px-4 py-4 text-left"
              >
                <div>
                  <p className="font-medium text-foreground">{path.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{path.summary}</p>
                </div>
                <span className="mt-1 text-xs uppercase tracking-[0.18em] text-primary">
                  {open ? hideLabel : openLabel}
                </span>
              </button>
              {open ? (
                <div className="border-t border-border/60 px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {whatToDoLabel}
                  </p>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
                    {path.details.map((detail) => (
                      <li key={detail} className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                  {path.message ? (
                    <div className="mt-4 rounded-md border border-border/60 bg-secondary/30 p-4">
                      <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                        {suggestedMessageLabel}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-foreground">
                        {path.message}
                      </p>
                    </div>
                  ) : null}
                  <div className="mt-4">
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 text-sm font-medium text-primary"
                    >
                      {path.action}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ExploreIntelligenceConfidenceCard({
  title,
  description,
  score,
  items,
}: {
  title: string;
  description: string;
  score: string;
  items: Array<{ label: string; value: string }>;
}) {
  return (
    <div className="mt-5 rounded-lg border border-border/60 bg-background/55 p-5">
      <div className="mb-3 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        <p className="text-3xl font-semibold text-foreground">{score}</p>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-secondary">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: score }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-md border border-border/60 bg-secondary/20 px-4 py-3"
          >
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              {item.label}
            </p>
            <p className="mt-2 text-base font-medium text-foreground">
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
