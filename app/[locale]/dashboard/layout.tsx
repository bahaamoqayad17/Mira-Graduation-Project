import { getServerProfile } from "@/lib/auth/server-profile";
import { getBusiness } from "@/actions/business-actions";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { requireAccessForRoute } from "@/lib/auth/server-guards";

export const dynamic = "force-dynamic";

export default async function DashboardLayoutPage({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const profileResult = await getServerProfile();
  const data = requireAccessForRoute(profileResult, locale, "/dashboard");
  const businessResult = await getBusiness();
  const business =
    "success" in businessResult && businessResult.success
      ? businessResult.data
      : undefined;

  return (
    <DashboardLayout business={business} user={data.user}>
      {children}
    </DashboardLayout>
  );
}
