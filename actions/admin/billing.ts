"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminBillingPageData, AdminBillingStat, AdminListQuery } from "@/types/admin";
import {
  asRecord,
  buildAdminQueryParams,
  formatCurrency,
  formatPercent,
  getActionErrorMessage,
  pickNumber,
  toList,
} from "@/lib/admin/data";
import {
  mapBillingInvoiceRow,
  mapBillingPaymentRow,
  mapBillingPlanRow,
  mapBillingSubscriptionRow,
} from "./core-analytics";
export async function getAdminBillingPageData(
  query?: AdminListQuery,
): Promise<ActionResult<AdminBillingPageData>> {
  try {
    const params = buildAdminQueryParams(query);
    const [
      summaryResponse,
      subscriptionsResponse,
      paymentsResponse,
      failedPaymentsResponse,
      invoicesResponse,
      plansResponse,
    ] = await Promise.all([
      axios.get<unknown>("admin/billing/summary"),
      axios.get<unknown>("admin/billing/subscriptions", { params }),
      axios.get<unknown>("admin/billing/payments", { params }),
      axios.get<unknown>("admin/billing/failed-payments", { params }),
      axios.get<unknown>("admin/billing/invoices", { params }),
      axios.get<unknown>("admin/settings/plans"),
    ]);

    const summary = asRecord(summaryResponse.data) ?? {};

    const stats: AdminBillingStat[] = [
      {
        name: "MRR",
        value: formatCurrency(summary.mrr),
        helper: "Provider-seat billing model",
      },
      {
        name: "Active subscriptions",
        value: new Intl.NumberFormat("en-US").format(
          pickNumber(summary.activeSubscriptions),
        ),
        helper: "Current recurring customers",
      },
      {
        name: "Churn rate",
        value: formatPercent(summary.churnRate),
        helper: "Monthly subscription churn",
      },
      {
        name: "Failed payments",
        value: new Intl.NumberFormat("en-US").format(
          pickNumber(summary.failedPayments),
        ),
        helper: "Needs operator review",
      },
    ];

    return {
      success: true,
      data: {
        stats,
        subscriptions: toList(subscriptionsResponse.data).map(
          mapBillingSubscriptionRow,
        ),
        payments: toList(paymentsResponse.data).map(mapBillingPaymentRow),
        failedPayments: toList(failedPaymentsResponse.data).map(
          mapBillingPaymentRow,
        ),
        invoices: toList(invoicesResponse.data).map(mapBillingInvoiceRow),
        plans: toList(plansResponse.data).map(mapBillingPlanRow),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin billing"),
    };
  }
}



