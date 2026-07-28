import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import type { BillingCheckoutState, CheckoutNotice } from "./shared";

export function PaymentsCheckoutNotice({
  checkoutNotice,
  checkoutState,
  onDismiss,
}: {
  checkoutNotice: CheckoutNotice;
  checkoutState: BillingCheckoutState;
  onDismiss: () => void;
}) {
  return (
    <Alert
      className={`border ${
        checkoutNotice.tone === "success"
          ? "border-primary/30 bg-primary/5"
          : checkoutNotice.tone === "pending"
            ? "border-warning/30 bg-warning/10"
            : "border-destructive/20 bg-destructive/5"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <checkoutNotice.icon className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
          <div className="space-y-1">
            <AlertTitle>{checkoutNotice.title}</AlertTitle>
            <AlertDescription>
              {checkoutNotice.description}
              {checkoutState.invoiceId ? (
                <span className="mt-1 block text-xs text-muted-foreground">
                  Invoice: {checkoutState.invoiceId}
                </span>
              ) : null}
            </AlertDescription>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onDismiss}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </Alert>
  );
}
