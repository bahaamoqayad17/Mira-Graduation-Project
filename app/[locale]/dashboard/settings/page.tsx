import { getKnowledgeBaseItems } from "@/actions/knowledge-base-actions";
import { getBusiness } from "@/actions/business-actions";
import { ApiKnowledgeBaseItem } from "@/types/knowledge-base";
import { ApiBusiness } from "@/types/business";
import SettingsClient from "./client";

export default async function SettingsPage() {
  let knowledgeBaseItems: ApiKnowledgeBaseItem[] = [];
  let businessData: ApiBusiness | null = null;

  try {
    const knowledgeBaseResult = await getKnowledgeBaseItems();
    if (knowledgeBaseResult.success && knowledgeBaseResult.data) {
      knowledgeBaseItems = knowledgeBaseResult.data;
    }
  } catch (error) {
    console.error("Error fetching knowledge base items:", error);
  }

  try {
    const businessResult = await getBusiness();
    if (businessResult.success && businessResult.data) {
      businessData = businessResult.data;
    }
  } catch (error) {
    console.error("Error fetching business data:", error);
  }

  return (
    <SettingsClient
      initialKnowledgeBaseItems={knowledgeBaseItems}
      initialBusinessData={businessData}
    />
  );
}
