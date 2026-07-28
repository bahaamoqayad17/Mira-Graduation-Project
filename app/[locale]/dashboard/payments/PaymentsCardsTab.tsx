import { motion } from "framer-motion";
import { CheckCircle, CreditCard } from "lucide-react";
import type { PaymentsCopy } from "./shared";

export function PaymentsCardsTab({
  savedCards,
  t,
}: {
  savedCards: Array<{ brand: string; customer: string; expiry: string; last4: string }>;
  t: PaymentsCopy;
}) {
  return (
    <motion.div
      className="overflow-hidden rounded-xl border border-border bg-card"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="border-b border-border px-5 py-4">
        <h2 className="font-medium text-foreground">{t("cards.title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("cards.description")}</p>
      </div>
      <div className="divide-y divide-border">
        {savedCards.map((card, index) => (
          <motion.div
            key={`${card.customer}-${card.last4}-${index}`}
            className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-secondary/30"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-accent/10">
              <CreditCard className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-foreground">{card.customer}</p>
              <p className="text-sm text-muted-foreground">
                {card.brand} **** {card.last4}
              </p>
            </div>
            <div className="text-sm text-muted-foreground">
              {t("cards.expires", { expiry: card.expiry })}
            </div>
          </motion.div>
        ))}
      </div>
      <div className="border-t border-border bg-gradient-to-r from-success/5 to-transparent px-5 py-4">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle className="h-4 w-4 text-success" />
          {t("cards.tokenized")}
        </p>
      </div>
    </motion.div>
  );
}
