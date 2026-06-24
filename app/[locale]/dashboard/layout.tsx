import { getProfile } from "@/actions/auth-actions";
import { getBusiness } from "@/actions/business-actions";
import DashboardLayout from "@/components/layout/DashboardLayout";

export default async function DashboardLayoutPage({
  children,
}: {
  children: React.ReactNode;
}) {
  const businessResult = await getBusiness();
  const profileResult = await getProfile();
  const business =
    "success" in businessResult && businessResult.success
      ? businessResult.data
      : undefined;
  const data =
    "success" in profileResult && profileResult.success
      ? profileResult.data
      : undefined;

  return (
    <DashboardLayout business={business} user={data?.user}>
      {children}
    </DashboardLayout>
  );
}
