import { getAdminWaitlistDetailPageData } from "@/actions/admin";
import type {
  AdminWaitlistDetail,
  AdminWaitlistOpportunity,
} from "@/types/admin";
import AdminWaitlistDetailClient from "./client";

type AdminWaitlistDetailPageProps = {
  params: Promise<{
    waitlistId: string;
  }>;
};

export default async function AdminWaitlistDetailPage({
  params,
}: AdminWaitlistDetailPageProps) {
  const { waitlistId } = await params;

  const fallbackEntry: AdminWaitlistDetail = {
    id: waitlistId,
    guest: "Ahmad Khalil",
    business: "Mira Salon",
    service: "Haircut",
    status: "matched",
    preferredTime: "Today after 3:00 PM",
    value: "$45",
    createdAt: "18 min ago",
  };

  const fallbackOpportunities: AdminWaitlistOpportunity[] = [
    {
      provider: "Lina Haddad",
      time: "Today, 4:30 PM",
      confidence: "94%",
      reason: "Provider opened a matching slot.",
    },
    {
      provider: "Sami Darwish",
      time: "Today, 5:00 PM",
      confidence: "82%",
      reason: "Nearby slot with matching service duration.",
    },
  ];

  const result = await getAdminWaitlistDetailPageData(waitlistId);
  const entry = result.success ? result.data.entry : fallbackEntry;
  const opportunities = result.success
    ? result.data.opportunities
    : fallbackOpportunities;

  return <AdminWaitlistDetailClient entry={entry} opportunities={opportunities} />;
}

