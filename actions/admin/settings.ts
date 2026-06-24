"use server";

import axios from "@/lib/axios";
import type { ActionResult } from "@/types/actions";
import type { AdminSettingsPageData, AdminFeatureFlagsPageData, AdminSettingsPlansPageData, AdminSettingsAiPageData, AdminSettingsTemplatesPageData, AdminSettingsIntegrationsPageData, AdminSettingsAdminUsersPageData, AdminFeatureFlagMetric, AdminSettingsPlanMetric, AdminTemplateMetric, AdminAdminUserMetric } from "@/types/admin";
import {
  asRecord,
  getActionErrorMessage,
  pickNumber,
  pickString,
  toList,
} from "@/lib/admin/data";
import {
  mapAdminUserItem,
  mapFeatureFlagItem,
  mapIntegrationItem,
  mapPlanItem,
  mapPromptVersion,
  mapSettingsPageData,
  mapTemplateItem,
} from "./core";
export async function getAdminSettingsPageData(): Promise<
  ActionResult<AdminSettingsPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/settings");
    return {
      success: true,
      data: mapSettingsPageData(response.data),
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin settings"),
    };
  }
}

export async function getAdminFeatureFlagsPageData(): Promise<
  ActionResult<AdminFeatureFlagsPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/settings/feature-flags");
    const record = asRecord(response.data) ?? {};
    const flags = toList(record.flags ?? response.data).map(mapFeatureFlagItem);
    const metrics: AdminFeatureFlagMetric[] = [
      {
        label: "Total flags",
        value: new Intl.NumberFormat("en-US").format(flags.length),
        icon: "total",
      },
      {
        label: "Audit-sensitive",
        value: new Intl.NumberFormat("en-US").format(
          flags.filter((flag) => flag.auditSensitive).length,
        ),
        icon: "audit",
      },
      {
        label: "Emergency flags",
        value: new Intl.NumberFormat("en-US").format(
          flags.filter((flag) => flag.name.toLowerCase().includes("pause")).length,
        ),
        icon: "emergency",
      },
    ];

    return {
      success: true,
      data: { metrics, flags },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch feature flags"),
    };
  }
}

export async function getAdminSettingsPlansPageData(): Promise<
  ActionResult<AdminSettingsPlansPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/settings/plans");
    const plans = toList(asRecord(response.data)?.plans ?? response.data).map(mapPlanItem);
    const metrics: AdminSettingsPlanMetric[] = [
      {
        label: "Active plans",
        value: new Intl.NumberFormat("en-US").format(
          plans.filter((plan) => plan.state === "active").length,
        ),
        icon: "plans",
      },
      {
        label: "Custom contracts",
        value: new Intl.NumberFormat("en-US").format(
          plans.filter((plan) => plan.name.toLowerCase().includes("custom")).length,
        ),
        icon: "contracts",
      },
      {
        label: "Pricing-sensitive changes",
        value: new Intl.NumberFormat("en-US").format(
          plans.filter((plan) => plan.state !== "active").length,
        ),
        icon: "pricing",
      },
    ];

    return {
      success: true,
      data: { metrics, plans },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin plans"),
    };
  }
}

export async function getAdminSettingsAiPageData(): Promise<
  ActionResult<AdminSettingsAiPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/settings/ai");
    const record = asRecord(response.data) ?? {};

    return {
      success: true,
      data: {
        primaryModel:
          pickString(record.primaryModel ?? record.defaultModel) ||
          "gpt-4.1-mini",
        fallbackModel: pickString(record.fallbackModel) || "gpt-4o-mini",
        defaultTone:
          pickString(record.defaultTone ?? record.tone) ||
          "Warm, attentive, professional",
        systemPromptBaseline:
          pickString(record.systemPromptBaseline ?? record.systemPrompt) ||
          "MIRA should sound natural, welcoming, and confident while protecting booking accuracy and business hospitality.",
        promptVersions: toList(record.promptVersions ?? record.versions).map(
          mapPromptVersion,
        ),
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch AI settings"),
    };
  }
}

export async function getAdminSettingsTemplatesPageData(): Promise<
  ActionResult<AdminSettingsTemplatesPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/settings/templates");
    const templates = toList(asRecord(response.data)?.templates ?? response.data).map(
      mapTemplateItem,
    );
    const metrics: AdminTemplateMetric[] = [
      {
        label: "Active templates",
        value: new Intl.NumberFormat("en-US").format(templates.length),
        icon: "active",
      },
      {
        label: "Needs review",
        value: new Intl.NumberFormat("en-US").format(
          templates.filter((template) => template.variables.length === 0).length,
        ),
        icon: "review",
      },
      {
        label: "Editable surfaces",
        value: Array.from(new Set(templates.map((template) => template.channel))).join(" + "),
        icon: "surfaces",
      },
    ];

    return {
      success: true,
      data: { metrics, templates },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch templates"),
    };
  }
}

export async function getAdminSettingsIntegrationsPageData(): Promise<
  ActionResult<AdminSettingsIntegrationsPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/settings/integrations");
    const integrations = toList(
      asRecord(response.data)?.integrations ?? response.data,
    ).map(mapIntegrationItem);

    return {
      success: true,
      data: { integrations },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch integrations"),
    };
  }
}

export async function getAdminSettingsAdminUsersPageData(): Promise<
  ActionResult<AdminSettingsAdminUsersPageData>
> {
  try {
    const response = await axios.get<unknown>("admin/settings/admin-users");
    const users = toList(asRecord(response.data)?.users ?? response.data).map(
      mapAdminUserItem,
    );
    const record = asRecord(response.data) ?? {};
    const metrics: AdminAdminUserMetric[] = [
      {
        label: "Active admins",
        value: new Intl.NumberFormat("en-US").format(
          users.filter((user) => user.status === "active").length,
        ),
        icon: "users",
      },
      {
        label: "Privileged roles",
        value: new Intl.NumberFormat("en-US").format(
          users.filter((user) => /super|owner|admin/i.test(user.role)).length,
        ),
        icon: "shield",
      },
      {
        label: "Pending invites",
        value: new Intl.NumberFormat("en-US").format(
          pickNumber(record.pendingInvites, 0),
        ),
        icon: "invites",
      },
    ];

    return {
      success: true,
      data: { metrics, users },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to fetch admin users"),
    };
  }
}

export async function updateAdminFeatureFlagStatus(
  flagKey: string,
  nextStatus: "active" | "inactive",
): Promise<ActionResult<{ message: string; status: "active" | "inactive" }>> {
  try {
    await axios.patch(`admin/settings/feature-flags/${encodeURIComponent(flagKey)}`, {
      status: nextStatus,
      enabled: nextStatus === "active",
    });

    return {
      success: true,
      data: {
        message: "Feature flag updated successfully",
        status: nextStatus,
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to update feature flag"),
    };
  }
}

export async function updateAdminSettings(
  payload: AdminSettingsPageData,
): Promise<ActionResult<{ message: string }>> {
  try {
    await axios.patch("admin/settings", payload);

    return {
      success: true,
      data: {
        message: "Admin settings updated successfully",
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to update admin settings"),
    };
  }
}

export async function updateAdminAiSettings(
  payload: Pick<
    AdminSettingsAiPageData,
    "primaryModel" | "fallbackModel" | "defaultTone" | "systemPromptBaseline"
  >,
): Promise<ActionResult<{ message: string }>> {
  try {
    await axios.patch("admin/settings/ai", payload);

    return {
      success: true,
      data: {
        message: "AI defaults updated successfully",
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to update AI defaults"),
    };
  }
}

export async function inviteAdminUser(payload: {
  name: string;
  email: string;
  role: string;
}): Promise<ActionResult<{ message: string }>> {
  try {
    await axios.post("admin/settings/admin-users", payload);

    return {
      success: true,
      data: {
        message: "Admin invite sent successfully",
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to invite admin user"),
    };
  }
}

export async function revokeAdminUserAccess(
  adminUserId: string,
): Promise<ActionResult<{ message: string }>> {
  try {
    await axios.patch(`admin/settings/admin-users/${encodeURIComponent(adminUserId)}`, {
      status: "revoked",
    });

    return {
      success: true,
      data: {
        message: "Admin access revoked successfully",
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to revoke admin access"),
    };
  }
}

export async function archiveAdminPlan(
  planId: string,
): Promise<ActionResult<{ message: string }>> {
  try {
    await axios.patch(`admin/settings/plans/${encodeURIComponent(planId)}`, {
      state: "archived",
    });

    return {
      success: true,
      data: {
        message: "Plan archived successfully",
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to archive plan"),
    };
  }
}

export async function disconnectAdminIntegration(
  integrationId: string,
): Promise<ActionResult<{ message: string }>> {
  try {
    await axios.patch(`admin/settings/integrations/${encodeURIComponent(integrationId)}`, {
      status: "disconnected",
    });

    return {
      success: true,
      data: {
        message: "Integration disconnect queued successfully",
      },
    };
  } catch (error: unknown) {
    return {
      error: getActionErrorMessage(error, "Failed to disconnect integration"),
    };
  }
}



