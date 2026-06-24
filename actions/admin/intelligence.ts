"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminIntelligencePageData } from "@/types/admin";
import {
  asRecord,
  getActionErrorMessage,
  toList,
} from "@/lib/admin/data";
import {
  mapIntelligenceMetric,
  mapIntelligenceRecommendation,
  mapIntelligenceRisk,
} from "./core";
export async function getAdminIntelligencePageData(): Promise<
  ActionResult<AdminIntelligencePageData>
> {
  try {
    const response = await axios.get<unknown>("admin/intelligence/overview");
    const record = asRecord(response.data) ?? {};

    return {
      success: true,
      data: {
        metrics: toList(record.metrics ?? record.summary).map(mapIntelligenceMetric),
        risks: toList(record.risks ?? record.businessRisks).map(mapIntelligenceRisk),
        recommendations: toList(
          record.recommendations ?? record.opportunities,
        ).map(mapIntelligenceRecommendation),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(
        error,
        "Failed to fetch admin intelligence",
      ),
    };
  }
}



