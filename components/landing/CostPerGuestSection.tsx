"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BadgeDollarSign,
  Calculator,
  CheckCircle2,
  CircleDollarSign,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
  },
};

const COST_ROWS = [
  { label: "Monthly Rent", businessCost: "$2,100", value: 6.5 },
  { label: "Electricity", businessCost: "$500", value: 1.55 },
  { label: "Internet", businessCost: "$200", value: 0.62 },
  { label: "Business Phone", businessCost: "$150", value: 0.47 },
  { label: "Insurance", businessCost: "$1,000/year", value: 0.26 },
  { label: "Barber Chair", businessCost: "$2,000", value: 0.45 },
  { label: "Barber Station", businessCost: "$3,000", value: 0.68 },
  { label: "Clippers", businessCost: "$220", value: 0.1 },
  { label: "Trimmers", businessCost: "$220", value: 0.1 },
  { label: "Blades", businessCost: "$80", value: 0.4 },
  { label: "Shampoo", businessCost: "$40", value: 0.2 },
  { label: "Styling Products", businessCost: "$28", value: 0.14 },
  { label: "Disinfectant", businessCost: "$8", value: 0.04 },
  { label: "Cleaning Supplies", businessCost: "$25", value: 0.13 },
  { label: "Card Processing", businessCost: "2.9% + $0.30", value: 2.19 },
  {
    label: "MIRA Platform",
    businessCost: "$50/mo + $0.75 per booking",
    value: 1.0,
  },
];

const COST_ROW_VALUES = COST_ROWS.map((row) => row.value);

const SERVICE_PRICE = 65;
const FINAL_COST_PER_GUEST = 15.83;
const FINAL_GROSS_PROFIT = 49.17;
const ROW_REVEAL_DELAY_MS = 450;
const TOTAL_ANIMATION_DURATION_MS = 1200;
const PROFIT_ANIMATION_DURATION_MS = 1200;

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

export default function CostPerGuestSection() {
  const t = useTranslations("HomePage");
  const costRows = useMemo(() => {
    try {
      const translatedRows = t.raw("costPerGuest.rows") as Array<{
        label: string;
        businessCost: string;
      }>;
      return translatedRows.map((row, index) => ({
        ...row,
        value: COST_ROW_VALUES[index] ?? 0,
      }));
    } catch {
      return COST_ROWS;
    }
  }, [t]);
  const whyItems = useMemo(() => {
    try {
      return t.raw("costPerGuest.whyItems") as string[];
    } catch {
      return [
        "Price services with more confidence.",
        "Protect your margins before they quietly shrink.",
        "See the profit behind every appointment in real terms.",
      ];
    }
  }, [t]);
  const [isRunning, setIsRunning] = useState(false);
  const [revealedRows, setRevealedRows] = useState(0);
  const [animatedTotal, setAnimatedTotal] = useState(0);
  const [animatedProfit, setAnimatedProfit] = useState(0);
  const [showProfit, setShowProfit] = useState(false);

  const displayedTotal = useMemo(
    () =>
      costRows.slice(0, revealedRows).reduce(
        (sum, item) => sum + item.value,
        0,
      ),
    [costRows, revealedRows],
  );

  useEffect(() => {
    if (!isRunning) return;

    let timeoutId: number | undefined;

    if (revealedRows < costRows.length) {
      timeoutId = window.setTimeout(() => {
        setRevealedRows((current) => current + 1);
      }, ROW_REVEAL_DELAY_MS);
      return () => window.clearTimeout(timeoutId);
    }

    let totalAnimationFrame = 0;
    const totalStart = performance.now();
    const totalDuration = TOTAL_ANIMATION_DURATION_MS;

    const animateTotal = (now: number) => {
      const progress = Math.min((now - totalStart) / totalDuration, 1);
      setAnimatedTotal(FINAL_COST_PER_GUEST * progress);
      if (progress < 1) {
        totalAnimationFrame = window.requestAnimationFrame(animateTotal);
        return;
      }

      setAnimatedTotal(FINAL_COST_PER_GUEST);
      setShowProfit(true);

      const profitStart = performance.now();
      const profitDuration = PROFIT_ANIMATION_DURATION_MS;
      let profitAnimationFrame = 0;

      const animateProfit = (profitNow: number) => {
        const profitProgress = Math.min(
          (profitNow - profitStart) / profitDuration,
          1,
        );
        setAnimatedProfit(FINAL_GROSS_PROFIT * profitProgress);
        if (profitProgress < 1) {
          profitAnimationFrame = window.requestAnimationFrame(animateProfit);
          return;
        }

        setAnimatedProfit(FINAL_GROSS_PROFIT);
        setIsRunning(false);
      };

      profitAnimationFrame = window.requestAnimationFrame(animateProfit);

      timeoutId = window.setTimeout(() => {
        window.cancelAnimationFrame(profitAnimationFrame);
      }, profitDuration + 100);
    };

    totalAnimationFrame = window.requestAnimationFrame(animateTotal);

    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      window.cancelAnimationFrame(totalAnimationFrame);
    };
  }, [costRows.length, isRunning, revealedRows]);

  const handleCalculate = () => {
    setIsRunning(true);
    setRevealedRows(0);
    setAnimatedTotal(0);
    setAnimatedProfit(0);
    setShowProfit(false);
  };

  return (
    <section className="relative overflow-hidden bg-background py-24 md:py-32">
      <div
        className="pointer-events-none absolute left-1/4 top-1/2 h-[420px] w-[420px] -translate-y-1/2 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, hsl(var(--cyan) / 0.12), transparent 68%)",
        }}
      />
      <div
        className="pointer-events-none absolute right-1/4 top-1/2 h-[420px] w-[420px] -translate-y-1/2 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 45% 45%, hsl(var(--primary) / 0.16), transparent 68%)",
        }}
      />

      <div className="container relative mx-auto px-6">
        <motion.div
          className="mx-auto max-w-3xl text-center"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={fadeInUp}
        >
          <Badge variant="outline" className="mb-5 bg-card">
            <BadgeDollarSign className="me-1.5 h-3.5 w-3.5 text-primary" />
            {t("costPerGuest.badge")}
          </Badge>
          <h2 className="text-headline text-foreground">
            {t("costPerGuest.sectionTitle")}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-xl font-medium leading-relaxed text-foreground/92">
            {t("costPerGuest.sectionSubtitle")}
          </p>
          <p className="mx-auto mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">
            {t("costPerGuest.sectionDescription")}
          </p>
        </motion.div>

        <motion.div
          className="mx-auto mt-14 grid max-w-6xl gap-6 lg:grid-cols-[0.9fr_1.1fr]"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={fadeInUp}
        >
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-card p-7 shadow-ambient">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-semibold text-foreground">
                    {t("costPerGuest.calloutTitle")}
                  </p>
                  <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                    {t("costPerGuest.calloutSubtitle")}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {t("costPerGuest.calloutDescription")}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-ambient">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-foreground">
                  <Sparkles className="h-4 w-4" />
                </div>
                <p className="text-base font-medium text-foreground">
                  {t("costPerGuest.whyTitle")}
                </p>
              </div>
              <div className="space-y-3">
                {whyItems.map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-3 rounded-lg border border-border bg-background/70 px-3 py-3"
                  >
                    <CircleDollarSign className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="text-sm leading-relaxed text-muted-foreground">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-ambient">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-lg font-medium text-foreground">
                    {t("costPerGuest.analysisTitle")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("costPerGuest.analysisSubtitle")}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                onClick={handleCalculate}
                disabled={isRunning}
                className="btn-gradient bg-primary text-primary-foreground hover:opacity-95"
              >
                {isRunning
                  ? t("costPerGuest.calculating")
                  : t("costPerGuest.calculate")}
              </Button>
            </div>

            <div className="rounded-xl border border-border/70 bg-background/70 p-4">
              <div className="overflow-hidden rounded-xl border border-border/70 bg-card/40">
                <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.9fr)] gap-3 border-b border-border/70 px-3 py-3 text-left text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground sm:px-4 sm:text-xs sm:tracking-[0.18em]">
                  <span>{t("costPerGuest.tableHeaders.expense")}</span>
                  <span>{t("costPerGuest.tableHeaders.businessCost")}</span>
                  <span>{t("costPerGuest.tableHeaders.perGuest")}</span>
                </div>

                <div className="divide-y divide-border/60">
                  {costRows.map((row, index) => {
                    const isVisible = index < revealedRows;

                    return (
                      <motion.div
                        key={row.label}
                        initial={false}
                        animate={{
                          opacity: isVisible ? 1 : 0.28,
                          y: isVisible ? 0 : 6,
                        }}
                        transition={{ duration: 0.3 }}
                        className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.9fr)] items-start gap-3 px-3 py-3 sm:px-4"
                      >
                        <div className="flex items-start gap-3">
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isVisible ? "text-emerald-400" : "text-border"
                            }`}
                          />
                          <span className="text-sm leading-relaxed text-foreground">
                            {row.label}
                          </span>
                        </div>
                        <span className="text-sm leading-relaxed text-foreground/92">
                          {row.businessCost}
                        </span>
                        <span className="text-sm font-medium leading-relaxed text-foreground">
                          {isVisible ? formatCurrency(row.value) : "--"}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 grid gap-4 border-t border-border/70 pt-5 sm:grid-cols-2">
                <div className="rounded-xl border border-primary/20 bg-primary/8 p-4">
                  <p className="text-xs font-medium uppercase tracking-[0.22em] text-primary">
                    {t("costPerGuest.estimatedCostLabel")}
                  </p>
                  <p className="mt-3 text-4xl font-semibold tracking-tight text-foreground">
                    {formatCurrency(animatedTotal || displayedTotal)}
                  </p>
                </div>

                <div className="rounded-xl border border-border/70 bg-card/70 p-4">
                  <div className="grid gap-3">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                        {t("costPerGuest.servicePriceLabel")}
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-foreground">
                        {formatCurrency(SERVICE_PRICE)}
                      </p>
                    </div>
                    <div className="text-center text-primary">↓</div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                        {t("costPerGuest.grossProfitLabel")}
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-foreground">
                        {formatCurrency(showProfit ? animatedProfit : 0)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-border/70 bg-background/60 px-4 py-3">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("costPerGuest.footerNote")}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
