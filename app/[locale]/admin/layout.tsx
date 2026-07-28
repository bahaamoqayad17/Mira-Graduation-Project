import AdminLayout from "@/components/layout/AdminLayout";
import { getServerProfile } from "@/lib/auth/server-profile";
import { requireAccessForRoute } from "@/lib/auth/server-guards";

export const dynamic = "force-dynamic";

export default async function AdminLayoutPage({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const profileResult = await getServerProfile();
  const profile = requireAccessForRoute(profileResult, locale, "/admin");

  return <AdminLayout profile={profile}>{children}</AdminLayout>;
}
