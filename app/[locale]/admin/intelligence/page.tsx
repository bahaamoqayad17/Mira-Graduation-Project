import { getAdminIntelligencePageData } from "@/actions/admin";
import type {
  AdminIntelligenceMetric,
  AdminIntelligenceRecommendationItem,
  AdminIntelligenceRiskItem,
} from "@/types/admin";
import AdminIntelligenceClient from "./client";

const fallbackMetrics: AdminIntelligenceMetric[] = [
  { labelKey: "health", value: "87", change: "+3" },
  { labelKey: "quality", value: "92%", change: "+4%" },
  { labelKey: "opportunities", value: "$18.6k", change: "+$3.4k" },
  { labelKey: "risk", value: "14", change: "-5" },
];

const fallbackRisks: AdminIntelligenceRiskItem[] = [
  {
    business: "Urban Cuts",
    type: "churn",
    score: "82",
    reason: "Low MIRA usage and one failed payment.",
  },
  {
    business: "Glow Med Spa",
    type: "support",
    score: "74",
    reason: "Two AI correction tickets in the last 24 hours.",
  },
  {
    business: "Fresh Fades Studio",
    type: "noshow",
    score: "69",
    reason: "No-show rate is above cohort average.",
  },
];

const fallbackRecommendations: AdminIntelligenceRecommendationItem[] = [
  {
    title: "Enable payment reminders for Glow Med Spa",
    impact: "$2.4k",
    confidence: "91%",
    owner: "Revenue",
  },
  {
    title: "Review fallback prompt for booking conflicts",
    impact: "18 fewer escalations",
    confidence: "84%",
    owner: "AI Quality",
  },
  {
    title: "Offer waitlist automation to Elite Cuts",
    impact: "$1.1k",
    confidence: "79%",
    owner: "Success",
  },
];

export default async function AdminIntelligencePage() {
  const result = await getAdminIntelligencePageData();
  const metrics = result.success ? result.data.metrics : fallbackMetrics;
  const risks = result.success ? result.data.risks : fallbackRisks;
  const recommendations = result.success
    ? result.data.recommendations
    : fallbackRecommendations;

  return (
    <AdminIntelligenceClient
      metrics={metrics}
      risks={risks}
      recommendations={recommendations}
    />
  );
}

