"use server";

import axios from "@/lib/axios";
import { revalidateCustomersPages } from "@/actions/revalidate";

// Create Customer
export async function createCustomer(data: {
  name: string;
  mobile_number: string;
  email: string;
  vip?: boolean;
}) {
  try {
    const response = await axios.post(`customers`, {
      name: data.name,
      mobile_number: data.mobile_number,
      email: data.email,
      vip: data.vip,
    });
    revalidateCustomersPages();

    return { success: true, data: response.data };
  } catch (error: any) {
    console.error("Create customer error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to create customer";
    return { error: errorMessage };
  }
}

// Get All Customers
export async function getCustomers(limit?: number) {
  try {
    const response = await axios.get(
      `customers${limit !== undefined ? `?limit=${limit}` : ""}`,
    );

    return { success: true, data: response.data };
  } catch (error: any) {
    console.error("Get customers error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to fetch customers";
    return { error: errorMessage };
  }
}

// Get Customer by ID
export async function getCustomerById(id: string) {
  try {
    const response = await axios.get(`customers/${id}`);

    return { success: true, data: response.data };
  } catch (error: any) {
    console.error("Get customer error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to fetch customer";
    return { error: errorMessage };
  }
}

// Update Customer
export async function updateCustomer(
  id: string,
  data: {
    name?: string;
    mobile_number?: string;
    email?: string;
    vip?: boolean;
  },
) {
  try {
    const response = await axios.patch(`customers/${id}`, data);
    revalidateCustomersPages();

    return { success: true, data: response.data };
  } catch (error: any) {
    console.error("Update customer error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to update customer";
    return { error: errorMessage };
  }
}

// Delete Customer
export async function deleteCustomer(id: string) {
  try {
    await axios.delete(`customers/${id}`);
    revalidateCustomersPages();

    return { success: true };
  } catch (error: any) {
    console.error("Delete customer error:", error);
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Failed to delete customer";
    return { error: errorMessage };
  }
}
