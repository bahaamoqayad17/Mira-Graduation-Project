"use client";

import { useEffect, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { DollarSign, Layers3, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { archiveAdminPlan } from "@/actions/admin";
import AdminSubpageNav, {
  settingsSubpageItems,
} from "@/components/admin/AdminSubpageNav";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminSettingsPlanItem, AdminSettingsPlanMetric } from "@/types/admin";

const iconMap = {
  plans: Layers3,
  contracts: DollarSign,
  pricing: ShieldAlert,
};

export default function AdminPlansClient({
  metrics,
  plans,
}: {
  metrics: AdminSettingsPlanMetric[];
  plans: AdminSettingsPlanItem[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [items, setItems] = useState(plans);
  const [pendingPlan, setPendingPlan] = useState<AdminSettingsPlanItem | null>(null);

  useEffect(() => {
    setItems(plans);
  }, [plans]);

  const handleArchive = () => {
    if (!pendingPlan) return;

    startTransition(async () => {
      const result = await archiveAdminPlan(pendingPlan.id);

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      setItems((current) =>
        current.map((plan) =>
          plan.id === pendingPlan.id ? { ...plan, state: "archived" } : plan,
        ),
      );
      toast.success(result.data.message);
      setPendingPlan(null);
      router.refresh();
    });
  };

  return (
    <>
      <motion.div
        className="space-y-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div>
          <h1 className="text-2xl font-medium text-foreground">Plan Management</h1>
          <p className="mt-1 text-muted-foreground">
            Control pricing plans, seat-based billing copy, and change-sensitive catalog updates.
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

        <div className="grid gap-4 lg:grid-cols-3">
          {items.map((plan) => (
            <div key={plan.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-medium text-foreground">{plan.name}</h2>
                  <p className="text-sm text-muted-foreground">{plan.seatPrice}</p>
                </div>
                <Badge variant="outline" className="capitalize">
                  {plan.state}
                </Badge>
              </div>
              <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                <p>{plan.usagePrice}</p>
                <p>{plan.businesses} businesses assigned</p>
                <p>Changes should write billing-plan audit events.</p>
              </div>
              <div className="mt-5 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toast.message("Plan editing still needs its dedicated edit form.")}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isPending || plan.state === "archived"}
                  onClick={() => setPendingPlan(plan)}
                >
                  Archive
                </Button>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <AlertDialog
        open={Boolean(pendingPlan)}
        onOpenChange={(open) => !open && setPendingPlan(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive this plan?</AlertDialogTitle>
            <AlertDialogDescription>
              Plan changes are billing-sensitive. The backend should block unsafe archives when businesses still depend on the plan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isPending} onClick={handleArchive}>
              {isPending ? "Archiving..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

