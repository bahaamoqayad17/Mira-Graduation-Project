import { getAdminLogsPageData } from "@/actions/admin";
import { parseAdminListQuery } from "@/lib/admin/data";
import type { AdminAuditLogRow } from "@/types/admin";
import AdminLogsClient from "./client";

const fallbackLogs: AdminAuditLogRow[] = [
  {
    id: "LOG-001",
    timestamp: "2026-06-21T14:32:15",
    actor: { name: "Sarah Chen", email: "sarah@lucien.ai", type: "admin" },
    action: "admin.login",
    category: "auth",
    resource: "Admin Portal",
    details: "Successful admin login from verified device.",
    ipAddress: "192.168.1.105",
    severity: "info",
    metadata: { device: "Chrome on macOS", sessionId: "sess_1fa93a", mfa: true },
  },
  {
    id: "LOG-002",
    timestamp: "2026-06-21T13:28:00",
    actor: { name: "System", email: "system@lucien.ai", type: "system" },
    action: "billing.payment_retried",
    category: "billing",
    resource: "Glow Med Spa",
    details: "Automatic retry triggered for failed provider-seat invoice.",
    ipAddress: "10.0.0.1",
    severity: "warning",
    target: { label: "Glow Med Spa", href: "/admin/businesses/business_4" },
    metadata: { invoiceId: "inv_8802", retryAttempt: 2 },
  },
  {
    id: "LOG-003",
    timestamp: "2026-06-21T11:55:20",
    actor: { name: "System", email: "system@lucien.ai", type: "system" },
    action: "security.failed_login",
    category: "security",
    resource: "Admin Portal",
    details: "Multiple failed login attempts detected from suspicious IP.",
    ipAddress: "45.33.12.89",
    severity: "critical",
    metadata: { attemptCount: 12, blocked: true },
  },
];

interface AdminLogsPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminLogsPage({
  searchParams,
}: AdminLogsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const result = await getAdminLogsPageData(
    parseAdminListQuery(resolvedSearchParams),
  );
  const logs = "success" in result && result.success ? result.data.logs : fallbackLogs;

  return <AdminLogsClient initialLogs={logs} />;
}

