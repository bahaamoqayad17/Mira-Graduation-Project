"use client";

import SupportTicketsClient from "@/app/[locale]/dashboard/support-tickets/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import type { ApiSupportTicket } from "@/types/support-ticket";

const tickets: ApiSupportTicket[] = [
  {
    _id: "ticket-1",
    reportedByType: "business",
    title: "Waitlist booking should keep premium service price visible",
    description:
      "Business wants the recovery booking to show the premium ticket amount before final confirmation.",
    issueType: "dashboard_issue",
    severity: "medium",
    status: "reviewing",
    sourcePage: "Waitlist flow",
    tags: ["waitlist", "pricing"],
    createdAt: "2026-07-25T11:00:00.000Z",
    updatedAt: "2026-07-26T09:30:00.000Z",
  },
  {
    _id: "ticket-2",
    reportedByType: "business",
    title: "Calendar sync edge case after late cancellation",
    description:
      "A just-cancelled slot briefly showed as unavailable before the waitlist message went out.",
    issueType: "calendar_sync",
    severity: "high",
    status: "open",
    sourcePage: "Bookings",
    tags: ["calendar", "cancellation"],
    createdAt: "2026-07-24T15:40:00.000Z",
    updatedAt: "2026-07-26T13:10:00.000Z",
  },
  {
    _id: "ticket-3",
    reportedByType: "provider",
    title: "Provider wants color consultation note surfaced earlier",
    description:
      "Resolved in the demo plan by adding a stronger consultation reminder in the preferred response.",
    issueType: "bad_response",
    severity: "low",
    status: "resolved",
    sourcePage: "Conversations",
    tags: ["provider", "conversation"],
    createdAt: "2026-07-23T10:15:00.000Z",
    updatedAt: "2026-07-25T08:20:00.000Z",
  },
];

export default function DemoBusinessSupportTicketsPage() {
  const { hydrated } = useDemoStore();

  if (!hydrated) {
    return <div className="h-96 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return <SupportTicketsClient tickets={tickets} />;
}
