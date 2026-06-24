"use client";

import { useEffect, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Flag, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateAdminFeatureFlagStatus } from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
  settingsSubpageItems,
} from "@/components/admin/AdminSubpageNav";
import type {
  AdminFeatureFlagItem,
  AdminFeatureFlagMetric,
} from "@/types/admin";

const iconMap = {
  total: Flag,
  audit: ShieldAlert,
  emergency: AlertTriangle,
};

export default function AdminFeatureFlagsClient({
  metrics,
  flags,
}: {
  metrics: AdminFeatureFlagMetric[];
  flags: AdminFeatureFlagItem[];
}) {
  const router = useRouter();
  const [isSaving, startTransition] = useTransition();
  const [items, setItems] = useState(flags);
  const [pendingFlag, setPendingFlag] = useState<AdminFeatureFlagItem | null>(null);

  useEffect(() => {
    setItems(flags);
  }, [flags]);

  return (
    <>
      <motion.div
        className="space-y-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div>
          <h1 className="text-2xl font-medium text-foreground">Feature Flags</h1>
          <p className="mt-1 text-muted-foreground">
            Rollout control surfaces for product, ops, and emergency toggles.
          </p>
        </div>

        <AdminSubpageNav items={settingsSubpageItems} />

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
          <table className="w-full min-w-[920px]">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Flag</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Owner</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Rollout</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Status</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Audit</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((flag) => (
                <tr key={flag.key} className="hover:bg-secondary/20">
                  <td className="px-5 py-4">
                    <div>
                      <p className="font-medium text-foreground">{flag.name}</p>
                      <p className="text-sm text-muted-foreground">{flag.description}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-foreground">{flag.owner}</td>
                  <td className="px-5 py-4 text-sm text-foreground">{flag.rollout}</td>
                  <td className="px-5 py-4">
                    <Badge variant="outline" className="capitalize">
                      {flag.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-4">
                    {flag.auditSensitive ? (
                      <Badge className="bg-warning/10 text-warning">Audit-sensitive</Badge>
                    ) : (
                      <Badge variant="secondary">Standard</Badge>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-3">
                      <Switch
                        checked={flag.status === "active"}
                        disabled={isSaving}
                        onCheckedChange={() => setPendingFlag(flag)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      <AlertDialog
        open={Boolean(pendingFlag)}
        onOpenChange={(open) => !open && setPendingFlag(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change feature-flag state?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingFlag?.auditSensitive
                ? "This flag is marked audit-sensitive. The final API should require reason capture and write a full audit event."
                : "This mock confirmation mirrors the final rollout toggle flow."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isSaving}
              onClick={(event) => {
                event.preventDefault();
                if (!pendingFlag) return;

                const nextStatus =
                  pendingFlag.status === "active" ? "inactive" : "active";

                startTransition(async () => {
                  const result = await updateAdminFeatureFlagStatus(
                    pendingFlag.key,
                    nextStatus,
                  );

                  if ("error" in result) {
                    toast.error(result.error);
                    return;
                  }

                  setItems((current) =>
                    current.map((flag) =>
                      flag.key === pendingFlag.key
                        ? { ...flag, status: result.data.status }
                        : flag,
                    ),
                  );
                  toast.success(result.data.message);
                  setPendingFlag(null);
                  router.refresh();
                });
              }}
            >
              {isSaving ? "Saving..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

