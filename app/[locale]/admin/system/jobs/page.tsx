import { getAdminSystemJobsPageData } from "@/actions/admin";
import type { AdminSystemJob, AdminSystemJobsMetric } from "@/types/admin";
import AdminSystemJobsClient from "./client";

const fallbackMetrics: AdminSystemJobsMetric[] = [
  { label: "Failed jobs", value: "4", icon: "failed" },
  { label: "Running now", value: "9", icon: "running" },
  { label: "Oldest backlog", value: "11 min", icon: "backlog" },
];

const fallbackJobs: AdminSystemJob[] = [
  {
    id: "job_101",
    name: "calendar-sync.retry",
    queue: "integrations",
    status: "failed",
    attempts: 3,
    lastRun: "11 min ago",
  },
  {
    id: "job_102",
    name: "feedback-followup.send",
    queue: "messaging",
    status: "running",
    attempts: 1,
    lastRun: "2 min ago",
  },
  {
    id: "job_103",
    name: "billing-reconcile.daily",
    queue: "billing",
    status: "healthy",
    attempts: 0,
    lastRun: "1 hour ago",
  },
];

export default async function AdminSystemJobsPage() {
  const result = await getAdminSystemJobsPageData();
  const metrics = result.success ? result.data.metrics : fallbackMetrics;
  const jobs = result.success ? result.data.jobs : fallbackJobs;

  return <AdminSystemJobsClient metrics={metrics} jobs={jobs} />;
}

