"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminHealthPageData } from "@/types/admin";
import {
  getActionErrorMessage,
} from "@/lib/admin/data";
import {
  mapHealthPageData,
} from "./core";
export async function getAdminHealthPageData(): Promise<
  ActionResult<AdminHealthPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/health");
    return {
      success: true,
      data: mapHealthPageData(response.data),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin health"),
    };
  }
}



