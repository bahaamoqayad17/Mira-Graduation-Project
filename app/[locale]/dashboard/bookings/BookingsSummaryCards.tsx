"use client";

import { motion } from "framer-motion";
import { Clock, DollarSign, User } from "lucide-react";

interface BookingsSummaryCardsProps {
  summaryStats: {
    totalBookings: number;
    totalDuration: number;
    totalRevenue: number;
  };
  formatDuration: (minutes: number) => string;
  formatCurrency: (value: number) => string;
  labels: {
    totalBookings: string;
    bookedTime: string;
    expectedRevenue: string;
  };
}

export default function BookingsSummaryCards({
  summaryStats,
  formatDuration,
  formatCurrency,
  labels,
}: BookingsSummaryCardsProps) {
  return (
    <div className="grid grid-cols-3 gap-4">
      <motion.div
        className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
      >
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-accent/10">
            <User className="h-5 w-5 text-primary" strokeWidth={1.5} />
          </div>
        </div>
        <p className="text-2xl font-medium text-foreground">
          {summaryStats.totalBookings}
        </p>
        <p className="text-sm text-muted-foreground">{labels.totalBookings}</p>
      </motion.div>

      <motion.div
        className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
      >
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-accent/10">
            <Clock className="h-5 w-5 text-primary" strokeWidth={1.5} />
          </div>
        </div>
        <p className="text-2xl font-medium text-foreground">
          {formatDuration(summaryStats.totalDuration)}
        </p>
        <p className="text-sm text-muted-foreground">{labels.bookedTime}</p>
      </motion.div>

      <motion.div
        className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
      >
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-accent/10">
            <DollarSign className="h-5 w-5 text-primary" strokeWidth={1.5} />
          </div>
        </div>
        <p className="text-2xl font-medium text-foreground">
          {formatCurrency(summaryStats.totalRevenue)}
        </p>
        <p className="text-sm text-muted-foreground">
          {labels.expectedRevenue}
        </p>
      </motion.div>
    </div>
  );
}
