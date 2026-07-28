import { motion } from "framer-motion";
import { CreditCard, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ApiPayoutWithDates, PaymentsCopy } from "./shared";

export function PaymentsPayoutsTab({
  dataPayouts,
  formatCurrency,
  formatPayoutDate,
  getStatusLabel,
  locale,
  t,
}: {
  dataPayouts: ApiPayoutWithDates[];
  formatCurrency: (value: number) => string;
  formatPayoutDate: (dateStr: string, locale: string) => string;
  getStatusLabel: (status: string) => string;
  locale: string;
  t: PaymentsCopy;
}) {
  return (
    <motion.div
      className="space-y-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="font-medium text-foreground">{t("payouts.scheduleTitle")}</h3>
            <p className="text-sm text-muted-foreground">
              {t("payouts.scheduleDescription")}
            </p>
          </div>
          <Button variant="outline" size="sm" className="hover:border-primary/50">
            <RefreshCw size={14} className="mr-2" />
            {t("actions.refresh")}
          </Button>
        </div>

        <div className="space-y-4">
          {dataPayouts.length > 0 ? (
            dataPayouts
              .sort((a, b) => {
                const dateA = a.date || a.createdAt || a._id;
                const dateB = b.date || b.createdAt || b._id;
                return new Date(dateB).getTime() - new Date(dateA).getTime();
              })
              .map((payout, index) => {
                const payoutDate = payout.date || payout.createdAt;
                return (
                  <motion.div
                    key={payout._id}
                    className="flex items-center justify-between rounded-lg border border-border bg-secondary/30 p-4 transition-colors hover:border-primary/30"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {formatCurrency(payout.amount)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {payoutDate ? formatPayoutDate(payoutDate, locale) : t("notAvailable")}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                        payout.status === "paid"
                          ? "bg-success/10 text-success"
                          : payout.status === "in_transit"
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {getStatusLabel(payout.status)}
                    </span>
                  </motion.div>
                );
              })
          ) : (
            <div className="px-5 py-12 text-center">
              <p className="text-muted-foreground">{t("payouts.empty")}</p>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-4 font-medium text-foreground">{t("bank.title")}</h3>
        <div className="flex items-center gap-4 rounded-lg border border-border bg-gradient-to-br from-secondary/50 to-secondary/20 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-accent/10">
            <CreditCard className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-foreground">{t("bank.defaultName")}</p>
            <p className="text-sm text-muted-foreground">**** **** **** 4567</p>
          </div>
          <Button variant="ghost" size="sm">
            {t("actions.update")}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
