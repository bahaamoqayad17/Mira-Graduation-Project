import { redirect } from "next/navigation";

type BillingEntryPageProps = {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function BillingEntryPage({
  params,
  searchParams,
}: BillingEntryPageProps) {
  const { locale } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(resolvedSearchParams || {})) {
    if (typeof value === "string" && value.trim()) {
      query.set(key, value);
      continue;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        if (item?.trim()) {
          query.append(key, item);
        }
      }
    }
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";
  redirect(`/${locale}/dashboard/payments${suffix}`);
}
