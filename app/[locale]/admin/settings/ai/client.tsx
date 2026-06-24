"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Bot, GitBranch, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateAdminAiSettings } from "@/actions/admin";
import AdminSubpageNav, {
  settingsSubpageItems,
} from "@/components/admin/AdminSubpageNav";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AdminSettingsAiPageData } from "@/types/admin";

export default function AdminAiSettingsClient({
  initialData,
}: {
  initialData: AdminSettingsAiPageData;
}) {
  const router = useRouter();
  const [isSaving, startTransition] = useTransition();
  const [confirmMode, setConfirmMode] = useState<"promote" | "rollback" | null>(
    null,
  );
  const [form, setForm] = useState({
    primaryModel: initialData.primaryModel,
    fallbackModel: initialData.fallbackModel,
    defaultTone: initialData.defaultTone,
    systemPromptBaseline: initialData.systemPromptBaseline,
  });

  const handleSave = () => {
    startTransition(async () => {
      const result = await updateAdminAiSettings(form);

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      toast.success(result.data.message);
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
          <h1 className="text-2xl font-medium text-foreground">AI Defaults</h1>
          <p className="mt-1 text-muted-foreground">
            Global assistant defaults, prompt rollout, and rollback-safe controls.
          </p>
        </div>

        <AdminSubpageNav items={settingsSubpageItems} />

        <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-medium text-foreground">Default runtime</h2>
            <div className="mt-5 space-y-5">
              <div className="space-y-2">
                <Label>Primary model</Label>
                <Input
                  value={form.primaryModel}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, primaryModel: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Fallback model</Label>
                <Input
                  value={form.fallbackModel}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, fallbackModel: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Default tone</Label>
                <Input
                  value={form.defaultTone}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, defaultTone: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>System prompt baseline</Label>
                <Textarea
                  rows={8}
                  value={form.systemPromptBaseline}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      systemPromptBaseline: event.target.value,
                    }))
                  }
                />
              </div>
              <Button disabled={isSaving} onClick={handleSave}>
                {isSaving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-primary" />
                <h2 className="font-medium text-foreground">Prompt versions</h2>
              </div>
              <div className="mt-5 space-y-3">
                {initialData.promptVersions.map((version) => (
                  <div key={version.version} className="rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-foreground">{version.version}</p>
                        <p className="text-sm text-muted-foreground">
                          Rollout {version.rollout} - Quality {version.quality}
                        </p>
                      </div>
                      <Badge variant="outline">{version.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-primary" />
                <h2 className="font-medium text-foreground">Rollout actions</h2>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button onClick={() => setConfirmMode("promote")}>Promote new prompt</Button>
                <Button variant="outline" onClick={() => setConfirmMode("rollback")}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Roll back
                </Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Prompt promotions and rollbacks should always write audit events and preserve before/after snapshots.
              </p>
            </div>

            <div className="rounded-xl border border-warning/30 bg-warning/5 p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 text-warning" />
                <div>
                  <p className="font-medium text-foreground">Audit-sensitive surface</p>
                  <p className="text-sm text-muted-foreground">
                    This page controls global AI behavior. Final mutations should require operator identity and full diff logging.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <AlertDialog
        open={Boolean(confirmMode)}
        onOpenChange={(open) => !open && setConfirmMode(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmMode === "promote" ? "Promote prompt version?" : "Roll back prompt version?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This rollout control still needs its dedicated backend mutation before it can be tested safely.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                toast.message(
                  confirmMode === "promote"
                    ? "Prompt promotion endpoint still needs to be wired."
                    : "Prompt rollback endpoint still needs to be wired.",
                );
                setConfirmMode(null);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

