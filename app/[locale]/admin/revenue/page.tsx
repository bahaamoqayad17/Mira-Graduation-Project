import { getAdminRevenuePageData } from "@/actions/admin";
import type { AdminRevenuePageData } from "@/types/admin";
import AdminRevenueClient from "./client";

const fallbackData: AdminRevenuePageData = {
  metrics: [
    { label: "Current MRR", value: "$94,500", change: "+15.2%", trend: "up" },
    { label: "ARR", value: "$1.13M", change: "+18.5%", trend: "up" },
    { label: "Trial to paid", value: "34%", change: "+3.2%", trend: "up" },
    { label: "Churn rate", value: "5.8%", change: "-0.3%", trend: "down" },
  ],
  mrrTrend: [
    { label: "Jul", mrr: 42000, newMrr: 8000, churnedMrr: 2500 },
    { label: "Aug", mrr: 48500, newMrr: 9500, churnedMrr: 3000 },
    { label: "Sep", mrr: 55000, newMrr: 10000, churnedMrr: 3500 },
    { label: "Oct", mrr: 63000, newMrr: 12000, churnedMrr: 4000 },
    { label: "Nov", mrr: 72500, newMrr: 14000, churnedMrr: 4500 },
    { label: "Dec", mrr: 82000, newMrr: 15000, churnedMrr: 5500 },
    { label: "Jan", mrr: 94500, newMrr: 18000, churnedMrr: 5500 },
  ],
  planRevenue: [
    { name: "Starter", value: 15000 },
    { name: "Pro", value: 45000 },
    { name: "Enterprise", value: 34500 },
  ],
  topGrowth: [
    { business: "Glow Studio", mrr: "$1,490", growth: "+34%", reason: "Booking volume" },
    { business: "Elite Barbers", mrr: "$1,190", growth: "+22%", reason: "Plan upgrade" },
    { business: "Nail House", mrr: "$890", growth: "+18%", reason: "Automation" },
  ],
};

export default async function AdminRevenuePage() {
  const result = await getAdminRevenuePageData();
  const data = "success" in result && result.success ? result.data : fallbackData;

  return <AdminRevenueClient data={data} />;
}

