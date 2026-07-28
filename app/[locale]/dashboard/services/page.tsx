import Client from "./client";
import { getCategories, getServices } from "@/actions/service-actions";
import type { ApiServiceCategory } from "@/types/service";
import { getTranslations } from "next-intl/server";

type ServiceCategorySummary = {
  _id: string;
  name: string;
  description?: string;
};

const mergeCategories = (
  primary: ApiServiceCategory[],
  fallback: ApiServiceCategory[],
): ApiServiceCategory[] => {
  const byId = new Map<string, ApiServiceCategory>();

  for (const category of [...fallback, ...primary]) {
    byId.set(category._id, category);
  }

  return Array.from(byId.values());
};

export default async function ServicesPage() {
  const result = await getServices();
  const categoriesResult = await getCategories();
  const t = await getTranslations("DashboardServices.errors");

  if (result.error) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{t("failedToLoad")}</p>
        </div>
      </div>
    );
  }

  const categoriesFromServices =
    result.categories?.map((category: ServiceCategorySummary) => ({
      _id: category._id,
      name: category.name,
      description: category.description,
    })) ?? [];

  const categoriesFromEndpoint =
    "data" in categoriesResult && categoriesResult.data
      ? categoriesResult.data
      : [];

  const categories = mergeCategories(
    categoriesFromServices,
    categoriesFromEndpoint,
  );

  return <Client data={result.data || []} categories={categories} />;
}
