"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Clock3, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { retryAdminSystemJob } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import AdminSubpageNav, {
  systemSubpageItems,
} from "@/components/admin/AdminSubpageNav";
import type { AdminSystemJob, AdminSystemJobsMetric } from "@/types/admin";

const iconMap = {
  failed: AlertTriangle,
  running: RefreshCw,
  backlog: Clock3,
};

export default function AdminSystemJobsClient({
  metrics,
  jobs,
}: {
  metrics: AdminSystemJobsMetric[];
  jobs: AdminSystemJob[];
}) {
  const router = useRouter();
  const [isRetrying, startTransition] = useTransition();
  const [pendingJob, setPendingJob] = useState<AdminSystemJob | null>(null);

  return (
    <>
      <motion.div
        className="space-y-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div>
          <h1 className="text-2xl font-medium text-foreground">System Jobs</h1>
          <p className="mt-1 text-muted-foreground">
            Background-job queue visibility, failures, retries, and operational recovery controls.
          </p>
        </div>

        <AdminSubpageNav items={systemSubpageItems} />

        <div className="grid gap-4 md:grid-cols-3">
          {metrics.map((item) => {
            const Icon = iconMap[item.icon];
            return (
              <div key={item.label} className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{item.label}</p>
                    <p className="mt-2 text-2xl font-semibold text-foreground">{item.value}</p>
                  </div>
                  <div className="rounded-lg bg-secondary/60 p-2">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Job</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Queue</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Status</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Attempts</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {jobs.map((job) => (
                <tr key={job.id} className="hover:bg-secondary/20">
                  <td className="px-5 py-4">
                    <div>
                      <p className="font-medium text-foreground">{job.name}</p>
                      <p className="text-sm text-muted-foreground">{job.lastRun}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-foreground">{job.queue}</td>
                  <td className="px-5 py-4">
                    <Badge variant="outline">{job.status}</Badge>
                  </td>
                  <td className="px-5 py-4 text-sm text-foreground">{job.attempts}</td>
                  <td className="px-5 py-4 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isRetrying}
                      onClick={() => setPendingJob(job)}
                    >
                      Retry job
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      <AlertDialog
        open={Boolean(pendingJob)}
        onOpenChange={(open) => !open && setPendingJob(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retry job?</AlertDialogTitle>
            <AlertDialogDescription>
              Job retries should create audit events and preserve idempotency metadata in the final API.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isRetrying}
              onClick={(event) => {
                event.preventDefault();
                if (!pendingJob) return;

                startTransition(async () => {
                  const result = await retryAdminSystemJob(pendingJob.id);

                  if ("error" in result) {
                    toast.error(result.error);
                    return;
                  }

                  toast.success(result.data.message);
                  setPendingJob(null);
                  router.refresh();
                });
              }}
            >
              {isRetrying ? "Retrying..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

