"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminFeedbackPageData, AdminFeedbackMetric } from "@/types/admin";
import {
  asRecord,
  getActionErrorMessage,
  toList,
} from "@/lib/admin/data";
import {
  mapFeedbackItem,
  mapFeedbackMetric,
} from "./core";
export async function getAdminFeedbackPageData(): Promise<
  ActionResult<AdminFeedbackPageData>
> {
  try {
    const [summaryResponse, customerResponse, providerResponse, aiResponse] =
      await Promise.all([
        axios.get<unknown>("admin/feedback/summary"),
        axios.get<unknown>("admin/feedback/customer"),
        axios.get<unknown>("admin/feedback/provider"),
        axios.get<unknown>("admin/feedback/ai"),
      ]);

    const summary = asRecord(summaryResponse.data) ?? {};

    const metrics: AdminFeedbackMetric[] = [
      mapFeedbackMetric(summary.total ?? summary.totalFeedback, {
        labelKey: "total",
        icon: "total",
      }),
      mapFeedbackMetric(summary.positive ?? summary.positiveFeedback, {
        labelKey: "positive",
        icon: "positive",
      }),
      mapFeedbackMetric(summary.negative ?? summary.negativeFeedback, {
        labelKey: "negative",
        icon: "negative",
      }),
      mapFeedbackMetric(summary.wouldUseAgain ?? summary.wouldUseAgainRate, {
        labelKey: "wouldUseAgain",
        icon: "wouldUseAgain",
      }),
      mapFeedbackMetric(summary.confusing ?? summary.confusionRate, {
        labelKey: "confusing",
        icon: "confusing",
      }),
      mapFeedbackMetric(summary.satisfaction ?? summary.averageSatisfaction, {
        labelKey: "satisfaction",
        icon: "satisfaction",
      }),
    ];

    const feedback = [
      ...toList(customerResponse.data).map((item) =>
        mapFeedbackItem(item, "customer"),
      ),
      ...toList(providerResponse.data).map((item) =>
        mapFeedbackItem(item, "provider"),
      ),
      ...toList(aiResponse.data).map((item) => mapFeedbackItem(item, "ai")),
    ];

    return {
      success: true,
      data: {
        metrics,
        feedback,
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin feedback"),
    };
  }
}



