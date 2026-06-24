import { getAdminBillingPageData } from "@/actions/admin";
import { parseAdminListQuery } from "@/lib/admin/data";
import type { AdminBillingPageData } from "@/types/admin";
import AdminBillingClient from "./client";

const fallbackData: AdminBillingPageData = {
  stats: [
    { name: "MRR", value: "$24,453", helper: "Provider-seat billing model" },
    { name: "Active subscriptions", value: "247", helper: "204 active, 31 trialing, 12 custom" },
    { name: "Churn rate", value: "2.4%", helper: "Below quarterly alert threshold" },
    { name: "Failed payments", value: "3", helper: "Retry queue requires review" },
  ],
  subscriptions: [
    {
      id: "sub_101",
      business: "Elite Cuts Barbershop",
      plan: "MIRA Basic",
      providerSeats: 3,
      monthlyBase: "$150",
      usageEstimate: "$39.75",
      status: "active",
      nextBilling: "2026-07-01",
      paymentMethod: "Visa 4242",
    },
    {
      id: "sub_102",
      business: "Glow Med Spa",
      plan: "MIRA Basic",
      providerSeats: 2,
      monthlyBase: "$100",
      usageEstimate: "$18.00",
      status: "past_due",
      nextBilling: "2026-06-24",
      paymentMethod: "Mastercard 8821",
    },
  ],
  payments: [
    {
      id: "pay_2201",
      business: "Elite Cuts Barbershop",
      type: "subscription",
      amount: "$150.00",
      status: "success",
      method: "Visa 4242",
      createdAt: "2026-06-18 09:12",
    },
  ],
  failedPayments: [
    {
      id: "pay_2203",
      business: "Glow Med Spa",
      type: "subscription",
      amount: "$100.00",
      status: "failed",
      method: "Mastercard 8821",
      createdAt: "2026-06-19 07:45",
    },
  ],
  invoices: [
    {
      id: "inv_8801",
      business: "Elite Cuts Barbershop",
      total: "$189.75",
      status: "open",
      period: "Jun 1 - Jun 30",
      lineItems: ["3 provider seats", "53 confirmed bookings"],
    },
    {
      id: "inv_8802",
      business: "Glow Med Spa",
      total: "$118.00",
      status: "past_due",
      period: "Jun 1 - Jun 30",
      lineItems: ["2 provider seats", "24 confirmed bookings"],
    },
  ],
  plans: [
    {
      id: "plan_basic",
      name: "MIRA Basic",
      seatPrice: "$50 / provider seat",
      usagePrice: "$0.75 / confirmed booking",
      businesses: 204,
      status: "active",
    },
    {
      id: "plan_enterprise",
      name: "Enterprise Custom",
      seatPrice: "Custom",
      usagePrice: "Contract",
      businesses: 12,
      status: "draft",
    },
  ],
};

interface AdminBillingPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminBillingPage({
  searchParams,
}: AdminBillingPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const result = await getAdminBillingPageData(
    parseAdminListQuery(resolvedSearchParams),
  );
  const data = "success" in result && result.success ? result.data : fallbackData;

  return <AdminBillingClient data={data} />;
}

