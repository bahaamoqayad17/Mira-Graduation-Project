import ProviderLayout from "@/components/layout/ProviderLayout";
import { getProviderShellData } from "@/actions/provider-actions";
import { getServerProfile } from "@/lib/auth/server-profile";
import { requireAccessForRoute } from "@/lib/auth/server-guards";

export const dynamic = "force-dynamic";

export default async function ProviderDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const profileResult = await getServerProfile();
  const profile = requireAccessForRoute(profileResult, locale, "/provider");
  const initialData = await getProviderShellData(profile);

  return <ProviderLayout initialData={initialData}>{children}</ProviderLayout>;
}
