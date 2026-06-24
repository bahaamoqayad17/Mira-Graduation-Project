import { getAdminSupportPageData } from "@/actions/admin";
import { parseAdminListQuery } from "@/lib/admin/data";
import type { AdminSupportPageData, AdminSupportTicketRow } from "@/types/admin";
import AdminSupportClient from "./client";

const fallbackTickets: AdminSupportTicketRow[] = [
  {
    id: "TKT-001",
    subject: "AI not responding to booking requests",
    business: "Style Studio",
    priority: "urgent",
    status: "open",
    category: "Technical",
    assignee: null,
    createdAt: "2026-06-21T10:30:00",
    updatedAt: "2026-06-21T10:30:00",
    messages: 3,
    internalNotes: [
      "Likely tied to webhook delays.",
      "Waiting on MIRA ops confirmation before reply.",
    ],
  },
  {
    id: "TKT-002",
    subject: "Need help setting up payment integration",
    business: "Wellness Center",
    priority: "high",
    status: "in_progress",
    category: "Billing",
    assignee: "Sarah Chen",
    createdAt: "2026-06-20T14:20:00",
    updatedAt: "2026-06-21T09:15:00",
    messages: 8,
    internalNotes: ["Stripe customer exists. Billing consent check pending."],
  },
  {
    id: "TKT-003",
    subject: "Feature request: Custom SMS templates",
    business: "Urban Cuts",
    priority: "medium",
    status: "waiting",
    category: "Feature Request",
    assignee: "Mike Johnson",
    createdAt: "2026-06-19T16:45:00",
    updatedAt: "2026-06-20T11:30:00",
    messages: 5,
    internalNotes: ["Good candidate for template library later phase."],
  },
];

const fallbackSummary: AdminSupportPageData["summary"] = {
  open: 1,
  inProgress: 2,
  urgent: 1,
  resolved: 0,
};

interface AdminSupportPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminSupportPage({
  searchParams,
}: AdminSupportPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const result = await getAdminSupportPageData(
    parseAdminListQuery(resolvedSearchParams),
  );

  const tickets =
    "success" in result && result.success ? result.data.tickets : fallbackTickets;
  const summary =
    "success" in result && result.success
      ? result.data.summary
      : fallbackSummary;

  return <AdminSupportClient initialTickets={tickets} summary={summary} />;
}

