import { getTeamMembers } from "@/actions/team-members-actions";
import { getCategories, getServices } from "@/actions/service-actions";
import Client from "./client";
import type { ApiServiceCategory } from "@/types/service";
import type { ApiTeamMember } from "@/types/team-member";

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

export default async function TeamPage() {
  const result = await getTeamMembers();
  const servicesResult = await getServices();
  const categoriesResult = await getCategories();

  if (result.error) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{result.error}</p>
        </div>
      </div>
    );
  }
  const raw = result.data;
  const data = Array.isArray(raw)
    ? raw
    : raw &&
        typeof raw === "object" &&
        Array.isArray((raw as { data?: unknown[] }).data)
      ? (raw as { data: unknown[] }).data
      : [];

  const categoriesFromServices =
    servicesResult.categories?.map((category) => ({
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

  return (
    <Client
      data={data as ApiTeamMember[]}
      services={servicesResult.data || []}
      categories={categories}
    />
  );
}
