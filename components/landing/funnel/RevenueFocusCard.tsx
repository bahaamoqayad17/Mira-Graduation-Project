"use client";

import { motion } from "framer-motion";

export default function RevenueFocusCard({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ label: string; value?: string }>;
}) {
  const subtitleRow = rows[0];
  const highlightRow = rows[1];
  const metricRows = rows.slice(2);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="overflow-hidden rounded-lg border border-border/70 bg-card/80 p-6 shadow-xl shadow-primary/5 backdrop-blur"
    >
      <p className="mb-5 text-sm font-medium uppercase tracking-[0.22em] text-muted-foreground">
        {title}
      </p>
      <div className="space-y-4">
        {subtitleRow ? (
          <motion.div
            key={subtitleRow.label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.4, delay: 0, ease: "easeOut" }}
            className="border-b border-border/60 pb-4"
          >
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-[0.98rem]">
              {subtitleRow.label}
            </p>
          </motion.div>
        ) : null}

        {highlightRow ? (
          <motion.div
            key={highlightRow.label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.4, delay: 0.08, ease: "easeOut" }}
            className="border-b border-border/60 pb-4"
          >
            <p className="text-xl font-medium leading-relaxed text-foreground sm:text-[2rem]">
              {highlightRow.label}
            </p>
          </motion.div>
        ) : null}

        {metricRows.map((row, index) => (
          <motion.div
            key={`${row.label}-${row.value}`}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{
              duration: 0.4,
              delay: (index + 2) * 0.08,
              ease: "easeOut",
            }}
            className="flex items-center justify-between gap-6 border-b border-border/60 pb-4 last:border-b-0 last:pb-0"
          >
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {row.label}
            </p>
            {row.value ? (
              <p className="text-right text-[2rem] font-semibold leading-none tracking-tight text-foreground sm:text-[3rem]">
                {row.value}
              </p>
            ) : null}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
