import { getSupportTickets } from "@/actions/support-ticket-actions";
import SupportTicketsClient from "./client";

export default async function SupportTicketsPage() {
  const result = await getSupportTickets();

  if ("error" in result) {
    return (
      <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4">
        <p className="text-destructive">{result.error}</p>
      </div>
    );
  }

  return <SupportTicketsClient tickets={result.data || []} />;
}
