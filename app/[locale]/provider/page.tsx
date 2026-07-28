import { getProviderOverviewPageData } from "@/actions/provider-actions";
import { requireAccessForRoute } from "@/lib/auth/server-guards";
import { getServerProfile } from "@/lib/auth/server-profile";
import Client from "./client";

export default async function ProviderOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const profileResult = await getServerProfile();
  const profile = requireAccessForRoute(profileResult, locale, "/provider");
  const data = await getProviderOverviewPageData(profile);
  return <Client data={data} />;
}
