import { getAdminMiraSummaryPageData } from "@/actions/admin";
import type {
  MiraConversationCost,
  MiraFailure,
  MiraLanguageUsage,
  MiraMetric,
  MiraModelUsage,
  MiraToolUsage,
} from "@/types/admin";
import AdminMiraOpsClient from "./client";

const metrics: MiraMetric[] = [
  {
    labelKey: "messages",
    value: "48.2k",
    change: "+18%",
    icon: "messages",
  },
  {
    labelKey: "conversations",
    value: "9.2k",
    change: "+11%",
    icon: "conversations",
  },
  {
    labelKey: "tokens",
    value: "8.4M",
    change: "+22%",
    icon: "tokens",
  },
  {
    labelKey: "cost",
    value: "$96.42",
    change: "+$12.80",
    icon: "cost",
  },
  {
    labelKey: "tools",
    value: "12.7k",
    change: "2.1% fail",
    icon: "tools",
  },
  {
    labelKey: "failures",
    value: "31",
    change: "-9%",
    icon: "failures",
  },
];

const modelUsage: MiraModelUsage[] = [
  {
    model: "openai/gpt-4.1-mini",
    calls: "32,420",
    cost: "$54.20",
    latency: "1.1s",
    share: 68,
  },
  {
    model: "openai/gpt-4.1",
    calls: "4,930",
    cost: "$38.90",
    latency: "1.8s",
    share: 22,
  },
  {
    model: "fallback/rules",
    calls: "1,380",
    cost: "$0.00",
    latency: "0.1s",
    share: 10,
  },
];

const failures: MiraFailure[] = [
  {
    id: "fail_001",
    business: "Glow Med Spa",
    conversation: "conversation_882",
    reason: "Booking tool returned unavailable provider",
    severity: "warning",
    time: "12 min ago",
  },
  {
    id: "fail_002",
    business: "Fresh Fades Studio",
    conversation: "conversation_771",
    reason: "Calendar sync timed out",
    severity: "critical",
    time: "28 min ago",
  },
  {
    id: "fail_003",
    business: "Mira Salon",
    conversation: "conversation_650",
    reason: "Fallback response used after model timeout",
    severity: "warning",
    time: "1 hour ago",
  },
];

const expensiveConversations: MiraConversationCost[] = [
  {
    id: "conversation_700",
    business: "Zen Wellness Spa",
    turns: 18,
    tokens: "8,420",
    cost: "$0.84",
    outcome: "resolved",
  },
  {
    id: "conversation_661",
    business: "Mira Salon",
    turns: 14,
    tokens: "6,980",
    cost: "$0.72",
    outcome: "escalated",
  },
  {
    id: "conversation_512",
    business: "Glow Med Spa",
    turns: 12,
    tokens: "5,600",
    cost: "$0.58",
    outcome: "failed",
  },
];

const toolUsage: MiraToolUsage[] = [
  {
    tool: "booking.availability",
    calls: 4820,
    failureRate: "1.8%",
    avgLatency: "420ms",
  },
  {
    tool: "booking.create",
    calls: 1832,
    failureRate: "3.4%",
    avgLatency: "610ms",
  },
  {
    tool: "customer.lookup",
    calls: 6910,
    failureRate: "0.6%",
    avgLatency: "190ms",
  },
  {
    tool: "service.search",
    calls: 4012,
    failureRate: "1.1%",
    avgLatency: "240ms",
  },
];

const languageUsage: MiraLanguageUsage[] = [
  {
    language: "English",
    conversations: 5420,
    cost: "$51.20",
    share: 59,
  },
  {
    language: "Arabic",
    conversations: 2780,
    cost: "$31.80",
    share: 30,
  },
  {
    language: "Spanish",
    conversations: 1040,
    cost: "$13.42",
    share: 11,
  },
];

export default async function AdminMiraOpsPage() {
  const result = await getAdminMiraSummaryPageData();
  const hasData = "success" in result && result.success;

  return (
    <AdminMiraOpsClient
      metrics={hasData ? result.data.metrics : metrics}
      modelUsage={hasData ? result.data.modelUsage : modelUsage}
      failures={hasData ? result.data.failures : failures}
      expensiveConversations={
        hasData ? result.data.expensiveConversations : expensiveConversations
      }
      toolUsage={hasData ? result.data.toolUsage : toolUsage}
      languageUsage={hasData ? result.data.languageUsage : languageUsage}
    />
  );
}

