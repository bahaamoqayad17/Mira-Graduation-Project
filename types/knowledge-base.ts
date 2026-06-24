export type KnowledgeBaseType = "faq" | "policy" | "service_info" | "custom";

export interface ApiKnowledgeBaseItem {
  _id: string;
  business: {
    _id: string;
    name: string;
  };
  type: KnowledgeBaseType;
  title: string;
  content: string;
  tags?: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Frontend-friendly interface (for form handling)
export interface KnowledgeBaseItem {
  _id?: string;
  type: KnowledgeBaseType;
  title: string;
  content: string;
  tags: string[];
  isActive: boolean;
}

// Type labels for UI
export const KNOWLEDGE_BASE_TYPE_LABELS: Record<KnowledgeBaseType, string> = {
  faq: "FAQ",
  policy: "Policy",
  service_info: "Service Info",
  custom: "Custom",
};

// Type descriptions for UI
export const KNOWLEDGE_BASE_TYPE_DESCRIPTIONS: Record<KnowledgeBaseType, string> = {
  faq: "Frequently asked questions that Lucien AI will use to answer customers",
  policy: "Business policies (cancellation, refund, etc.)",
  service_info: "Information about your services",
  custom: "Custom knowledge base items",
};
