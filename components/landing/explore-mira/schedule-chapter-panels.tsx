"use client";

import { motion } from "framer-motion";

export type ScheduleSlotState = "confirmed" | "pending" | "break" | "open";

const SLOT_STATE_STYLES: Record<ScheduleSlotState, string> = {
  confirmed: "border-success/25 bg-success/8",
  pending: "border-primary/25 bg-primary/8",
  break: "border-border/50 bg-secondary/30",
  open: "border-warning/30 bg-warning/8",
};

export function ExploreScheduleMetrics({
  occupancyLabel,
  occupancyValue,
  revenueLabel,
  revenueValue,
}: {
  occupancyLabel: string;
  occupancyValue: string;
  revenueLabel: string;
  revenueValue: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-4 self-start text-left sm:text-right">
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {occupancyLabel}
        </p>
        <p className="text-lg font-semibold text-foreground">{occupancyValue}</p>
      </div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {revenueLabel}
        </p>
        <p className="text-lg font-semibold text-foreground">{revenueValue}</p>
      </div>
    </div>
  );
}

export function ExploreScheduleSlotList({
  slots,
  bookedLabel,
  holdingLabel,
  blockedLabel,
  openLabel,
}: {
  slots: Array<{
    time: string;
    guest: string;
    service: string;
    state: ScheduleSlotState;
  }>;
  bookedLabel: string;
  holdingLabel: string;
  blockedLabel: string;
  openLabel: string;
}) {
  const statusLabels: Record<ScheduleSlotState, string> = {
    confirmed: bookedLabel,
    pending: holdingLabel,
    break: blockedLabel,
    open: openLabel,
  };

  return (
    <div className="space-y-3">
      {slots.map((slot) => (
        <motion.div
          key={`${slot.time}-${slot.guest}`}
          layout
          className={`grid grid-cols-[78px_1fr_auto] items-center gap-3 rounded-md border px-3 py-3 sm:grid-cols-[84px_1fr_auto] sm:gap-4 sm:px-4 ${SLOT_STATE_STYLES[slot.state]}`}
        >
          <p className="text-sm font-medium text-foreground">{slot.time}</p>
          <div className="min-w-0">
            <p className="text-sm font-medium leading-snug text-foreground">
              {slot.guest}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {slot.service}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground sm:text-xs sm:tracking-[0.14em]">
              {statusLabels[slot.state]}
            </p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
