"use client";

import { useEffect, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Shield, UserPlus, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { inviteAdminUser, revokeAdminUserAccess } from "@/actions/admin";
import AdminSubpageNav, {
  settingsSubpageItems,
} from "@/components/admin/AdminSubpageNav";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AdminAdminUserItem, AdminAdminUserMetric } from "@/types/admin";

const iconMap = {
  users: Users,
  shield: Shield,
  invites: UserPlus,
};

export default function AdminUsersClient({
  metrics,
  users,
}: {
  metrics: AdminAdminUserMetric[];
  users: AdminAdminUserItem[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [items, setItems] = useState(users);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [pendingUser, setPendingUser] = useState<AdminAdminUserItem | null>(null);
  const [inviteForm, setInviteForm] = useState({
    name: "",
    email: "",
    role: "Support",
  });

  useEffect(() => {
    setItems(users);
  }, [users]);

  const handleInvite = () => {
    if (!inviteForm.name || !inviteForm.email || !inviteForm.role) {
      toast.error("Name, email, and role are required.");
      return;
    }

    startTransition(async () => {
      const result = await inviteAdminUser(inviteForm);

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      toast.success(result.data.message);
      setInviteOpen(false);
      setInviteForm({ name: "", email: "", role: "Support" });
      router.refresh();
    });
  };

  const handleRevoke = () => {
    if (!pendingUser?.id) {
      toast.error("This admin row is missing an id, so revoke is disabled for now.");
      return;
    }

    startTransition(async () => {
      const result = await revokeAdminUserAccess(pendingUser.id!);

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      setItems((current) =>
        current.map((user) =>
          user.id === pendingUser.id ? { ...user, status: "revoked" } : user,
        ),
      );
      toast.success(result.data.message);
      setPendingUser(null);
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-medium text-foreground">Admin Users</h1>
            <p className="mt-1 text-muted-foreground">
              Invite operators, map roles, and control access to sensitive admin workflows.
            </p>
          </div>
          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="mr-2 h-4 w-4" />
                Invite admin
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite admin user</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    value={inviteForm.name}
                    onChange={(event) =>
                      setInviteForm((current) => ({ ...current, name: event.target.value }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={inviteForm.email}
                    onChange={(event) =>
                      setInviteForm((current) => ({ ...current, email: event.target.value }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Input
                    value={inviteForm.role}
                    onChange={(event) =>
                      setInviteForm((current) => ({ ...current, role: event.target.value }))
                    }
                  />
                </div>
                <Button disabled={isPending} onClick={handleInvite}>
                  {isPending ? "Sending..." : "Send invite"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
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
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">User</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Role</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">Status</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((user) => (
                <tr key={user.id ?? user.email} className="hover:bg-secondary/20">
                  <td className="px-5 py-4">
                    <div>
                      <p className="font-medium text-foreground">{user.name}</p>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-foreground">{user.role}</td>
                  <td className="px-5 py-4">
                    <Badge variant="outline">{user.status}</Badge>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isPending || !user.id}
                      onClick={() => setPendingUser(user)}
                    >
                      Revoke access
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      <AlertDialog
        open={Boolean(pendingUser)}
        onOpenChange={(open) => !open && setPendingUser(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke admin access?</AlertDialogTitle>
            <AlertDialogDescription>
              Admin-role changes are permission-sensitive and should always be audited.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isPending} onClick={handleRevoke}>
              {isPending ? "Revoking..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

