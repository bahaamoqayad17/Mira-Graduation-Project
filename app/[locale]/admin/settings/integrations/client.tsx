"use client";

import { useEffect, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Calendar, CreditCard, Send, Webhook } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { disconnectAdminIntegration } from "@/actions/admin";
import AdminSubpageNav, {
  settingsSubpageItems,
} from "@/components/admin/AdminSubpageNav";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { AdminIntegrationItem } from "@/types/admin";

const iconMap = {
  billing: CreditCard,
  messaging: Send,
  calendar: Calendar,
  webhook: Webhook,
};

export default function AdminIntegrationsClient({
  integrations,
}: {
  integrations: AdminIntegrationItem[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [items, setItems] = useState(integrations);
  const [pendingIntegration, setPendingIntegration] = useState<AdminIntegrationItem | null>(null);

  useEffect(() => {
    setItems(integrations);
  }, [integrations]);

  const handleDisconnect = () => {
    if (!pendingIntegration?.id) {
      toast.error("This integration is missing an id, so disconnect is unavailable.");
      return;
    }

    startTransition(async () => {
      const result = await disconnectAdminIntegration(pendingIntegration.id!);

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      setItems((current) =>
        current.map((integration) =>
          integration.id === pendingIntegration.id
            ? { ...integration, status: "disconnected" }
            : integration,
        ),
      );
      toast.success(result.data.message);
      setPendingIntegration(null);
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
          <h1 className="text-2xl font-medium text-foreground">Integrations</h1>
          <p className="mt-1 text-muted-foreground">
            Control integration health, environment bindings, and disconnect-safe operations.
          </p>
        </div>

        <AdminSubpageNav items={settingsSubpageItems} />

        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((integration) => {
            const Icon = iconMap[integration.icon];
            return (
              <div key={integration.id ?? integration.name} className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-secondary/60 p-2">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h2 className="font-medium text-foreground">{integration.name}</h2>
                      <p className="text-sm text-muted-foreground">{integration.description}</p>
                    </div>
                  </div>
                  <Badge variant="outline">{integration.status}</Badge>
                </div>
                <p className="mt-4 text-sm text-muted-foreground">
                  Owner: {integration.owner}
                </p>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Switch checked={integration.status === "healthy"} />
                    {integration.risky && (
                      <Badge className="bg-warning/10 text-warning">Audit-sensitive</Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toast.message("Reconnect flow still needs its dedicated backend mutation.")}
                    >
                      Reconnect
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isPending || !integration.id}
                      onClick={() => setPendingIntegration(integration)}
                    >
                      Disconnect
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      <AlertDialog
        open={Boolean(pendingIntegration)}
        onOpenChange={(open) => !open && setPendingIntegration(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect integration?</AlertDialogTitle>
            <AlertDialogDescription>
              Disconnect flows should be guarded, reversible where possible, and fully audited.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isPending} onClick={handleDisconnect}>
              {isPending ? "Disconnecting..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

