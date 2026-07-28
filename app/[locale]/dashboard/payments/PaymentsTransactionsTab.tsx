import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type { ApiPaymentsResponse } from "@/types/payment";
import type { PaymentsCopy } from "./shared";

export function PaymentsTransactionsTab({
  filter,
  filteredTransactions,
  formatCurrency,
  formatDate,
  getFilterLabel,
  getStatusIcon,
  getStatusLabel,
  getTypeIcon,
  locale,
  setFilter,
  t,
}: {
  filter: string;
  filteredTransactions: ApiPaymentsResponse["payments"];
  formatCurrency: (value: number) => string;
  formatDate: (dateStr: string, locale: string, t: PaymentsCopy) => string;
  getFilterLabel: (value: string) => string;
  getStatusIcon: (status: string) => ReactNode;
  getStatusLabel: (status: string) => string;
  getTypeIcon: (type: string) => ReactNode;
  locale: string;
  setFilter: (value: string) => void;
  t: PaymentsCopy;
}) {
  return (
    <motion.div
      className="overflow-hidden rounded-xl border border-border bg-card"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="font-medium text-foreground">{t("transactions.title")}</h2>
        <div className="flex gap-2">
          {["all", "payments", "refunds", "failed"].map((filterOption) => (
            <button
              key={filterOption}
              onClick={() => setFilter(filterOption)}
              className={`rounded-md px-3 py-1.5 text-xs capitalize transition-colors ${
                filter === filterOption
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {getFilterLabel(filterOption)}
            </button>
          ))}
        </div>
      </div>
      <div className="divide-y divide-border">
        {filteredTransactions.length > 0 ? (
          filteredTransactions.map((tx, index) => {
            const serviceName =
              typeof tx.booking?.service === "string"
                ? tx.booking.service
                : tx.booking?.service?.name || t("fallback.service");
            const customerName =
              tx.customer?.name || tx.booking?.customer?.name || t("fallback.customer");
            const displayAmount = tx.type === "refund" ? -tx.amount : tx.amount;

            return (
              <motion.div
                key={tx._id}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-secondary/30"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-secondary to-secondary/50">
                  {getTypeIcon(tx.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">{customerName}</p>
                  <p className="text-sm text-muted-foreground">{serviceName}</p>
                </div>
                <div className="text-sm text-muted-foreground">
                  {tx.method || t("notAvailable")}
                </div>
                <div
                  className={`w-20 text-right font-medium ${
                    displayAmount < 0 ? "text-warning" : "text-foreground"
                  }`}
                >
                  {formatCurrency(displayAmount)}
                </div>
                <div className="flex w-28 items-center gap-2">
                  {getStatusIcon(tx.status)}
                  <span
                    className={`text-sm capitalize ${
                      tx.status === "completed"
                        ? "text-success"
                        : tx.status === "pending"
                          ? "text-warning"
                          : "text-destructive"
                    }`}
                  >
                    {getStatusLabel(tx.status)}
                  </span>
                </div>
                <div className="w-36 text-right text-sm text-muted-foreground">
                  {formatDate(tx.date, locale, t)}
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="px-5 py-12 text-center">
            <p className="text-muted-foreground">{t("transactions.empty")}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
