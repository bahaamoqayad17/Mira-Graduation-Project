"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { RefreshCw, Webhook, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { retryAdminSystemWebhook } from "@/actions/admin";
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
import type {
  AdminSystemWebhook,
  AdminSystemWebhooksMetric,
} from "@/types/admin";

const iconMap = {
  retry: RefreshCw,
  investigating: XCircle,
  providers: Webhook,
};

export default function AdminSystemWebhooksClient({
  metrics,
  webhooks,
}: {
  metrics: AdminSystemWebhooksMetric[];
  webhooks: AdminSystemWebhook[];
}) {
  const router = useRouter();
  const [isRetrying, startTransition] = useTransition();
  const [pendingHook, setPendingHook] = useState<AdminSystemWebhook | null>(null);

  return (
    <>
      <motion.div
        className="space-y-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div>
          <h1 className="text-2xl font-medium text-foreground">System Webhooks</h1>
          <p className="mt-1 text-muted-foreground">
            Webhook delivery health, failed events, and controlled retry operations.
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
          <table className="w-full min-w-[760px]">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Provider</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Event</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Failures</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Status</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {webhooks.map((hook) => (
                <tr key={`${hook.provider}-${hook.event}`} className="hover:bg-secondary/20">
                  <td className="px-5 py-4 text-sm font-medium text-foreground">{hook.provider}</td>
                  <td className="px-5 py-4 text-sm text-foreground">{hook.event}</td>
                  <td className="px-5 py-4 text-sm text-foreground">{hook.failures}</td>
                  <td className="px-5 py-4">
                    <Badge variant="outline">{hook.status}</Badge>
                  </td>
                  <td className="px-5 py-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isRetrying || !hook.id}
                        onClick={() => setPendingHook(hook)}
                      >
                        Retry delivery
                      </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      <AlertDialog
        open={Boolean(pendingHook)}
        onOpenChange={(open) => !open && setPendingHook(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retry webhook delivery?</AlertDialogTitle>
            <AlertDialogDescription>
              Final webhook retries should be idempotent, reasoned, and visible in audit logs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isRetrying}
              onClick={(event) => {
                event.preventDefault();
                if (!pendingHook?.id) {
                  toast.error("Webhook retry is unavailable because this row is missing an id.");
                  return;
                }
                const webhookId = pendingHook.id;

                startTransition(async () => {
                  const result = await retryAdminSystemWebhook(webhookId);

                  if ("error" in result) {
                    toast.error(result.error);
                    return;
                  }

                  toast.success(result.data.message);
                  setPendingHook(null);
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

