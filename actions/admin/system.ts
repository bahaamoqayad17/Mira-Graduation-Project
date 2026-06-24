"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminSystemJobsPageData, AdminSystemWebhooksPageData, AdminSystemJobsMetric, AdminSystemWebhooksMetric } from "@/types/admin";
import {
  asRecord,
  getActionErrorMessage,
  pickString,
  toList,
} from "@/lib/admin/data";
import {
  mapSystemJob,
  mapSystemWebhook,
} from "./core";
export async function getAdminSystemJobsPageData(): Promise<
  ActionResult<AdminSystemJobsPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/health/jobs");
    const record = asRecord(response.data) ?? {};
    const jobs = toList(record.jobs ?? response.data).map(mapSystemJob);
    const metrics: AdminSystemJobsMetric[] = [
      {
        label: "Failed jobs",
        value: new Intl.NumberFormat("en-US").format(
          jobs.filter((job) => job.status === "failed").length,
        ),
        icon: "failed",
      },
      {
        label: "Running now",
        value: new Intl.NumberFormat("en-US").format(
          jobs.filter((job) => job.status === "running").length,
        ),
        icon: "running",
      },
      {
        label: "Oldest backlog",
        value: pickString(record.oldestBacklog) || "0 min",
        icon: "backlog",
      },
    ];

    return {
      success: true,
      data: { metrics, jobs },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch system jobs"),
    };
  }
}

export async function getAdminSystemWebhooksPageData(): Promise<
  ActionResult<AdminSystemWebhooksPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/health/webhooks");
    const record = asRecord(response.data) ?? {};
    const webhooks = toList(record.webhooks ?? response.data).map(mapSystemWebhook);
    const providers = new Set(webhooks.map((hook) => hook.provider)).size;
    const metrics: AdminSystemWebhooksMetric[] = [
      {
        label: "Retry-ready events",
        value: new Intl.NumberFormat("en-US").format(
          webhooks.filter((hook) => hook.status === "retry_ready").length,
        ),
        icon: "retry",
      },
      {
        label: "Investigating",
        value: new Intl.NumberFormat("en-US").format(
          webhooks.filter((hook) => hook.status === "investigating").length,
        ),
        icon: "investigating",
      },
      {
        label: "Tracked providers",
        value: new Intl.NumberFormat("en-US").format(providers),
        icon: "providers",
      },
    ];

    return {
      success: true,
      data: { metrics, webhooks },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch system webhooks"),
    };
  }
}

export async function retryAdminSystemJob(
  jobId: string,
): Promise<ActionResult<{ message: string }>> {
  try {
    await axios.post(`admin/system/jobs/${encodeURIComponent(jobId)}/retry`);

    return {
      success: true,
      data: {
        message: "Job retry queued successfully",
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to retry system job"),
    };
  }
}

export async function retryAdminSystemWebhook(
  webhookId: string,
): Promise<ActionResult<{ message: string }>> {
  try {
    await axios.post(`admin/system/webhooks/${encodeURIComponent(webhookId)}/retry`);

    return {
      success: true,
      data: {
        message: "Webhook retry queued successfully",
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to retry webhook delivery"),
    };
  }
}



