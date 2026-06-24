import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getSupportTicketById, getSupportTicketMessages } from "@/actions/support-ticket-actions";
import { Button } from "@/components/ui/button";
import SupportTicketDetailClient from "./SupportTicketDetailClient";

type SupportTicketDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function SupportTicketDetailPage({
  params,
}: SupportTicketDetailPageProps) {
  const { id } = await params;
  const t = await getTranslations("DashboardSupportTickets");
  const [ticketResult, messagesResult] = await Promise.all([
    getSupportTicketById(id),
    getSupportTicketMessages(id),
  ]);

  if ("error" in ticketResult) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4">
          <p className="text-destructive">{ticketResult.error}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/support-tickets">{t("actions.backToTickets")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <SupportTicketDetailClient
      ticket={ticketResult.data}
      initialMessages={"error" in messagesResult ? [] : messagesResult.data || []}
      messagesError={"error" in messagesResult ? messagesResult.error : undefined}
      imageBaseUrl={process.env.IMAGE_URL || ""}
    />
  );
}
