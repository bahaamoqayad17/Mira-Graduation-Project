"use server";

import axios from "@/lib/axios";
import { revalidateServicesPages } from "@/actions/revalidate";
import type {
  ApiService,
  ApiServiceCategory,
  ApiServicesByCategory,
} from "@/types/service";

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null;

const isServicesByCategory = (
  value: unknown,
): value is ApiServicesByCategory => {
  if (!isRecord(value)) return false;
  return (
    typeof value._id === "string" &&
    typeof value.name === "string" &&
    Array.isArray(value.services)
  );
};

const isServiceCategory = (value: unknown): value is ApiServiceCategory => {
  if (!isRecord(value)) return false;
  return typeof value._id === "string" && typeof value.name === "string";
};

const extractServicesPayloadArray = (payload: unknown): unknown[] | null => {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload)) return null;

  if (Array.isArray(payload.data)) return payload.data as unknown[];
  if (isRecord(payload.data)) {
    if (Array.isArray(payload.data.data)) return payload.data.data as unknown[];
    if (Array.isArray(payload.data.services))
      return payload.data.services as unknown[];
    if (Array.isArray(payload.data.categories))
      return payload.data.categories as unknown[];
  }
  if (Array.isArray(payload.services)) return payload.services as unknown[];
  if (Array.isArray(payload.categories)) return payload.categories as unknown[];

  return null;
};

const normalizeServicesResponse = (
  payload: unknown,
): {
  services: ApiService[];
  categories?: ApiServicesByCategory[];
} => {
  const payloadArray = extractServicesPayloadArray(payload);

  if (!payloadArray) {
    return { services: [] };
  }

  if (payloadArray.every(isServicesByCategory)) {
    const categories = payloadArray.map((category) => ({
      ...category,
      services: category.services.map((service) => ({
        ...service,
        category: service.category ?? category._id,
      })),
    }));

    return {
      services: categories.flatMap((category) => category.services),
      categories,
    };
  }

  return {
    services: payloadArray as ApiService[],
  };
};

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (
    isRecord(error) &&
    isRecord(error.response) &&
    isRecord(error.response.data)
  ) {
    const responseData = error.response.data;
    if (typeof responseData.message === "string") return responseData.message;
    if (typeof responseData.error === "string") return responseData.error;
  }

  return fallback;
};

const extractCategoriesPayloadArray = (payload: unknown): unknown[] | null => {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload)) return null;

  if (Array.isArray(payload.categories)) return payload.categories as unknown[];
  if (Array.isArray(payload.data)) return payload.data as unknown[];
  if (isRecord(payload.data)) {
    if (Array.isArray(payload.data.categories))
      return payload.data.categories as unknown[];
    if (Array.isArray(payload.data.data)) return payload.data.data as unknown[];
  }

  return null;
};

const normalizeCategoriesResponse = (
  payload: unknown,
): ApiServiceCategory[] => {
  const payloadArray = extractCategoriesPayloadArray(payload);
  if (!payloadArray) return [];
  return payloadArray.filter(isServiceCategory);
};

const extractSingleCategory = (payload: unknown): ApiServiceCategory | null => {
  if (isServiceCategory(payload)) return payload;
  if (!isRecord(payload)) return null;

  if (isServiceCategory(payload.category)) return payload.category;
  if (isServiceCategory(payload.data)) return payload.data;
  if (isRecord(payload.data) && isServiceCategory(payload.data.category)) {
    return payload.data.category;
  }

  return null;
};

// Create Service
export async function createService(data: {
  name: string;
  durationMins: number;
  price: number;
  category?: string;
  bufferBeforeMins?: number;
  bufferAfterMins?: number;
  description?: string;
}) {
  try {
    const payload: Record<string, unknown> = {
      name: data.name,
      durationMins: data.durationMins,
      price: data.price,
      bufferBeforeMins: data.bufferBeforeMins ?? 15,
      bufferAfterMins: data.bufferAfterMins ?? 15,
      description: data.description,
    };

    if (data.category) {
      payload.category = data.category;
    }

    const response = await axios.post(`services`, payload);
    revalidateServicesPages();

    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Create service error:", error);
    const errorMessage = getErrorMessage(error, "Failed to create service");
    return { error: errorMessage };
  }
}

// Get All Services
export async function getServices() {
  try {
    const response = await axios.get(`services`);
    const normalized = normalizeServicesResponse(response.data);

    return {
      success: true,
      data: normalized.services,
      categories: normalized.categories,
    };
  } catch (error: unknown) {
    console.error("Get services error:", error);
    const errorMessage = getErrorMessage(error, "Failed to fetch services");
    return { error: errorMessage };
  }
}

// Update Service
export async function updateService(
  id: string,
  data: {
    name?: string;
    durationMins?: number;
    price?: number;
    category?: string;
    bufferBeforeMins?: number;
    bufferAfterMins?: number;
    description?: string;
    isActive?: boolean;
  },
) {
  try {
    const response = await axios.patch(`services/${id}`, data);
    revalidateServicesPages();

    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Update service error:", error);
    const errorMessage = getErrorMessage(error, "Failed to update service");
    return { error: errorMessage };
  }
}

// Toggle Service Active Status
export async function toggleService(id: string) {
  try {
    const response = await axios.patch(`services/${id}/toggle`);
    revalidateServicesPages();

    return { success: true, data: response.data };
  } catch (error: unknown) {
    console.error("Toggle service error:", error);
    const errorMessage = getErrorMessage(
      error,
      "Failed to toggle service status",
    );
    return { error: errorMessage };
  }
}

// Delete Service
export async function deleteService(id: string) {
  try {
    await axios.delete(`services/${id}`);
    revalidateServicesPages();

    return { success: true };
  } catch (error: unknown) {
    console.error("Delete service error:", error);
    const errorMessage = getErrorMessage(error, "Failed to delete service");
    return { error: errorMessage };
  }
}

// Get All Categories
export async function getCategories() {
  try {
    const response = await axios.get(`categories`);

    return {
      success: true,
      data: normalizeCategoriesResponse(response.data),
    };
  } catch (error: unknown) {
    console.error("Get categories error:", error);
    const errorMessage = getErrorMessage(error, "Failed to fetch categories");
    return { error: errorMessage };
  }
}

// Create Category
export async function createCategory(data: {
  name: string;
  description?: string;
}) {
  try {
    const payload: Record<string, unknown> = {
      name: data.name,
    };

    if (data.description?.trim()) {
      payload.description = data.description.trim();
    }

    const response = await axios.post(`categories`, payload);
    revalidateServicesPages();

    const createdCategory = extractSingleCategory(response.data);

    return {
      success: true,
      data: createdCategory,
      raw: response.data,
    };
  } catch (error: unknown) {
    console.error("Create category error:", error);
    const errorMessage = getErrorMessage(error, "Failed to create category");
    return { error: errorMessage };
  }
}

// Update Category
export async function updateCategory(
  id: string,
  data: {
    name?: string;
    description?: string;
  },
) {
  try {
    const payload: Record<string, unknown> = {};

    if (typeof data.name === "string") {
      payload.name = data.name.trim();
    }

    if (typeof data.description === "string") {
      payload.description = data.description.trim();
    }

    const response = await axios.patch(`categories/${id}`, payload);
    revalidateServicesPages();

    const updatedCategory = extractSingleCategory(response.data);

    return {
      success: true,
      data: updatedCategory,
      raw: response.data,
    };
  } catch (error: unknown) {
    console.error("Update category error:", error);
    const errorMessage = getErrorMessage(error, "Failed to update category");
    return { error: errorMessage };
  }
}
