import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react";
import type { ApiBusinessBillingInvoiceDetail } from "@/types/business";
import type { ApiPayout } from "@/types/payment";

export type ApiPayoutWithDates = ApiPayout & {
  date?: string;
  createdAt?: string;
};

export type BillingCheckoutState = {
  payment: string | null;
  sessionId: string | null;
  invoiceId: string | null;
  invoiceDetail: ApiBusinessBillingInvoiceDetail | null;
  invoiceError: string | null;
};

export type PaymentsCopy = (
  key: string,
  values?: Record<string, string | number>,
) => string;

export type PaymentStat = {
  change: string;
  name: string;
  trend: "neutral" | "up";
  value: string;
};

export type CheckoutNotice = {
  description: string;
  icon: ComponentType<LucideProps>;
  title: string;
  tone: "cancelled" | "pending" | "success";
};
