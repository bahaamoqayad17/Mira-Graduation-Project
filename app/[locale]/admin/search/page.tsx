import { getAdminSearchPageData } from "@/actions/admin";
import { parseAdminListQuery } from "@/lib/admin/data";
import type { AdminSearchResult } from "@/types/admin";
import AdminSearchClient from "./client";

const results: AdminSearchResult[] = [
  {
    id: "business_123",
    type: "business",
    title: "Mira Salon",
    subtitle: "Owned by Sara Ali - Pro plan",
    status: "active",
    href: "/admin/businesses/business_123",
    matchedFields: ["business.name", "owner.name"],
    updatedAt: "2 min ago",
  },
  {
    id: "conversation_882",
    type: "conversation",
    title: "Booking conversation with Ahmad",
    subtitle: "Mira Salon - SMS - resolved by Mira",
    status: "resolved",
    href: "/admin/conversations/conversation_882",
    matchedFields: ["customer.name", "messages.body"],
    updatedAt: "8 min ago",
  },
  {
    id: "booking_441",
    type: "booking",
    title: "Haircut booking at 4:00 PM",
    subtitle: "Mira Salon - Ahmad - confirmed",
    status: "confirmed",
    href: "/admin/bookings/BK-1001",
    matchedFields: ["service.name", "customer.name"],
    updatedAt: "14 min ago",
  },
  {
    id: "ticket_009",
    type: "support",
    title: "Mira booked the wrong time",
    subtitle: "High severity - waiting on support",
    status: "high",
    href: "/admin/support/ticket_009",
    matchedFields: ["ticket.title", "business.name"],
    updatedAt: "28 min ago",
  },
  {
    id: "guest_513",
    type: "guest",
    title: "Ahmad Khalil",
    subtitle: "+970599000000 - 6 bookings",
    status: "returning",
    href: "/admin/search",
    matchedFields: ["customer.name", "customer.phone"],
    updatedAt: "1 hour ago",
  },
  {
    id: "payment_225",
    type: "payment",
    title: "$99 subscription payment",
    subtitle: "Mira Salon - Stripe - succeeded",
    status: "succeeded",
    href: "/admin/billing",
    matchedFields: ["payment.amount", "business.name"],
    updatedAt: "3 hours ago",
  },
];

const recentSearches = [
  "Mira Salon",
  "failed bookings",
  "Ahmad Khalil",
  "Stripe invoice",
];

interface AdminSearchPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminSearchPage({
  searchParams,
}: AdminSearchPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const query = parseAdminListQuery(resolvedSearchParams);
  const result = await getAdminSearchPageData(query);
  const data =
    "success" in result && result.success
      ? result.data
      : { results, recentSearches };

  return (
    <AdminSearchClient
      results={data.results}
      recentSearches={data.recentSearches}
      initialQuery={query.search ?? ""}
    />
  );
}

