import { motion } from "framer-motion";
import { TrendingUp } from "lucide-react";
import type { PaymentStat } from "./shared";

export function PaymentsStatsGrid({
  fadeInUp,
  paymentStats,
  staggerContainer,
}: {
  fadeInUp: {
    animate: { opacity: number; y: number };
    initial: { opacity: number; y: number };
    transition: { duration: number; ease: number[] };
  };
  paymentStats: PaymentStat[];
  staggerContainer: {
    animate: {
      transition: {
        staggerChildren: number;
      };
    };
  };
}) {
  return (
    <motion.div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      variants={staggerContainer}
    >
      {paymentStats.map((stat) => (
        <motion.div
          key={stat.name}
          className="rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{stat.name}</span>
            {stat.trend === "up" ? (
              <span className="flex items-center gap-1 text-xs text-success">
                <TrendingUp size={12} />
                {stat.change}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">{stat.change}</span>
            )}
          </div>
          <div className="bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-2xl font-medium text-transparent">
            {stat.value}
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}
