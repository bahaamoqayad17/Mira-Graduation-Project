import { getPayments } from "@/actions/payment-actions";
import { getBusinessBillingInvoiceDetail } from "@/actions/business-actions";
import Client from "./client";
import { getTranslations } from "next-intl/server";

type PaymentsPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PaymentsPage({ searchParams }: PaymentsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const invoiceIdValue = resolvedSearchParams?.invoiceId;
  const paymentValue = resolvedSearchParams?.payment;
  const sessionIdValue = resolvedSearchParams?.session_id;

  const invoiceId =
    typeof invoiceIdValue === "string" && invoiceIdValue.trim()
      ? invoiceIdValue.trim()
      : null;
  const payment =
    typeof paymentValue === "string" && paymentValue.trim()
      ? paymentValue.trim()
      : null;
  const sessionId =
    typeof sessionIdValue === "string" && sessionIdValue.trim()
      ? sessionIdValue.trim()
      : null;

  const [result, invoiceResult] = await Promise.all([
    getPayments(),
    invoiceId ? getBusinessBillingInvoiceDetail(invoiceId) : Promise.resolve(null),
  ]);
  const t = await getTranslations("DashboardPayments.errors");

  if (result.error) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{t("failedToLoad")}</p>
        </div>
      </div>
    );
  }

  return (
    <Client
      data={result.data}
      checkoutState={{
        payment,
        sessionId,
        invoiceId,
        invoiceDetail:
          invoiceResult && "success" in invoiceResult && invoiceResult.success
            ? invoiceResult.data
            : null,
        invoiceError:
          invoiceResult && "error" in invoiceResult
            ? (invoiceResult.error ?? null)
            : null,
      }}
    />
  );
}
