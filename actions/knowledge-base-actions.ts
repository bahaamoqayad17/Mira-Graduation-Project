"use server";

import axios from "@/lib/axios";
import {
  ApiKnowledgeBaseItem,
  KnowledgeBaseType,
} from "@/types/knowledge-base";
import { revalidateSettingsPages } from "@/actions/revalidate";

// Get All Knowledge Base Items
export async function getKnowledgeBaseItems() {
  try {
    const response = await axios.get("knowledge-base");
    return { success: true, data: response.data as ApiKnowledgeBaseItem[] };
  } catch (error: any) {
    console.error("Get knowledge base items error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to fetch knowledge base items";
    return { error: errorMessage };
  }
}

// Create Knowledge Base Item
export async function createKnowledgeBaseItem(data: {
  type: KnowledgeBaseType;
  title: string;
  content: string;
  tags?: string[];
  isActive?: boolean;
}) {
  try {
    const response = await axios.post(`knowledge-base`, {
      type: data.type,
      title: data.title,
      content: data.content,
      tags: data.tags || [],
      isActive: data.isActive ?? true,
    });
    revalidateSettingsPages();
    return { success: true, data: response.data as ApiKnowledgeBaseItem };
  } catch (error: any) {
    console.error("Create knowledge base item error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to create knowledge base item";
    return { error: errorMessage };
  }
}

// Update Knowledge Base Item
export async function updateKnowledgeBaseItem(
  id: string,
  data: {
    type?: KnowledgeBaseType;
    title?: string;
    content?: string;
    tags?: string[];
    isActive?: boolean;
  },
) {
  try {
    const response = await axios.patch(`knowledge-base/${id}`, data);
    revalidateSettingsPages();
    return { success: true, data: response.data as ApiKnowledgeBaseItem };
  } catch (error: any) {
    console.error("Update knowledge base item error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to update knowledge base item";
    return { error: errorMessage };
  }
}

// Delete Knowledge Base Item
export async function deleteKnowledgeBaseItem(id: string) {
  try {
    await axios.delete(`knowledge-base/${id}`);
    revalidateSettingsPages();
    return { success: true };
  } catch (error: any) {
    console.error("Delete knowledge base item error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to delete knowledge base item";
    return { error: errorMessage };
  }
}

// Toggle Knowledge Base Item Active Status
export async function toggleKnowledgeBaseItem(id: string) {
  try {
    const response = await axios.patch(`knowledge-base/${id}/toggle`);
    revalidateSettingsPages();
    return { success: true, data: response.data as ApiKnowledgeBaseItem };
  } catch (error: any) {
    console.error("Toggle knowledge base item error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to toggle knowledge base item status";
    return { error: errorMessage };
  }
}
