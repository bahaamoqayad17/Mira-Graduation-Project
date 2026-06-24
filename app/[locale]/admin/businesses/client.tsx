"use client";

import {
  type MouseEvent,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  ExternalLink,
  MoreVertical,
  Pause,
  Play,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { updateAdminBusinessMiraStatus } from "@/actions/admin";
import { Link } from "@/i18n/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import type { AdminBusinessRow, AdminRiskLevel, BusinessStatus, MiraStatus } from "@/types/admin";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

interface AdminBusinessesClientProps {
  initialBusinesses: AdminBusinessRow[];
}

const fallbackBusinesses: AdminBusinessRow[] = [
  {
    id: "business_1",
    name: "Elite Cuts Barbershop",
    owner: "Marcus Johnson",
    email: "marcus@elitecuts.com",
    phone: "+1 (555) 123-4567",
    status: "active",
    plan: "Pro",
    messagesThisMonth: 2340,
    bookingsThisMonth: 82,
    aiResolution: 94,
    healthScore: 91,
    risk: "low",
    revenue: "$450 / provider",
    joinedAt: "2024-08-15",
    lastActivity: "12 min ago",
    miraStatus: "active",
    atRiskReason: "Healthy usage and billing",
  },
  {
    id: "business_2",
    name: "Zen Wellness Spa",
    owner: "Sarah Chen",
    email: "sarah@zenwellness.com",
    phone: "+1 (555) 234-5678",
    status: "active",
    plan: "Enterprise",
    messagesThisMonth: 1890,
    bookingsThisMonth: 64,
    aiResolution: 92,
    healthScore: 88,
    risk: "low",
    revenue: "$750 / provider",
    joinedAt: "2024-09-02",
    lastActivity: "28 min ago",
    miraStatus: "active",
    atRiskReason: "Strong conversion and provider usage",
  },
  {
    id: "business_3",
    name: "Fresh Fades Studio",
    owner: "David Kim",
    email: "david@freshfades.com",
    phone: "+1 (555) 345-6789",
    status: "trial",
    plan: "Trial",
    messagesThisMonth: 567,
    bookingsThisMonth: 24,
    aiResolution: 86,
    healthScore: 72,
    risk: "medium",
    revenue: "$0",
    joinedAt: "2025-01-08",
    lastActivity: "45 min ago",
    miraStatus: "active",
    atRiskReason: "Trial ending in 3 days",
  },
  {
    id: "business_4",
    name: "Glow Med Spa",
    owner: "Emily Roberts",
    email: "emily@glowmedspa.com",
    phone: "+1 (555) 456-7890",
    status: "active",
    plan: "Pro",
    messagesThisMonth: 1234,
    bookingsThisMonth: 39,
    aiResolution: 78,
    healthScore: 68,
    risk: "medium",
    revenue: "$300 / provider",
    joinedAt: "2024-10-20",
    lastActivity: "1 hour ago",
    miraStatus: "paused",
    atRiskReason: "Billing friction and increased escalations",
  },
  {
    id: "business_5",
    name: "The Gentleman's Cut",
    owner: "James Wilson",
    email: "james@gentlemanscut.com",
    phone: "+1 (555) 567-8901",
    status: "churned",
    plan: "Pro",
    messagesThisMonth: 0,
    bookingsThisMonth: 0,
    aiResolution: 0,
    healthScore: 54,
    risk: "high",
    revenue: "$0",
    joinedAt: "2024-06-10",
    lastActivity: "14 days ago",
    miraStatus: "inactive",
    atRiskReason: "Churned after repeated failed payments",
  },
  {
    id: "business_6",
    name: "Serenity Hair Studio",
    owner: "Lisa Park",
    email: "lisa@serenityhair.com",
    phone: "+1 (555) 678-9012",
    status: "paused",
    plan: "Starter",
    messagesThisMonth: 890,
    bookingsThisMonth: 31,
    aiResolution: 90,
    healthScore: 84,
    risk: "low",
    revenue: "$150 / provider",
    joinedAt: "2024-11-05",
    lastActivity: "2 hours ago",
    miraStatus: "degraded",
    atRiskReason: "SMS provider degraded for this business",
  },
];

const statusClasses: Record<BusinessStatus, string> = {
  active: "bg-success/10 text-success",
  trial: "bg-primary/10 text-primary",
  churned: "bg-destructive/10 text-destructive",
  paused: "bg-warning/10 text-warning",
};

const miraClasses: Record<MiraStatus, string> = {
  active: "bg-success/10 text-success",
  paused: "bg-warning/10 text-warning",
  inactive: "bg-muted text-muted-foreground",
  degraded: "bg-destructive/10 text-destructive",
};

const riskClasses: Record<AdminRiskLevel, string> = {
  low: "bg-success/10 text-success",
  medium: "bg-warning/10 text-warning",
  high: "bg-destructive/10 text-destructive",
};

export default function AdminBusinesses({
  initialBusinesses,
}: AdminBusinessesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const t = useTranslations("AdminBusinesses");
  const locale = useLocale();
  const [businesses, setBusinesses] = useState<AdminBusinessRow[]>(
    initialBusinesses.length > 0 ? initialBusinesses : fallbackBusinesses,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [miraFilter, setMiraFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pendingAction, setPendingAction] = useState<{
    businessId: string;
    type: "pause" | "resume" | "flag";
    label: string;
  } | null>(null);

  useEffect(() => {
    setBusinesses(
      initialBusinesses.length > 0 ? initialBusinesses : fallbackBusinesses,
    );
  }, [initialBusinesses]);

  const filteredBusinesses = useMemo(() => {
    return businesses.filter((business) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        business.name.toLowerCase().includes(query) ||
        business.owner.toLowerCase().includes(query) ||
        business.email.toLowerCase().includes(query) ||
        business.phone.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || business.status === statusFilter;
      const matchesPlan = planFilter === "all" || business.plan === planFilter;
      const matchesRisk = riskFilter === "all" || business.risk === riskFilter;
      const matchesMira =
        miraFilter === "all" || business.miraStatus === miraFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPlan &&
        matchesRisk &&
        matchesMira
      );
    });
  }, [businesses, miraFilter, planFilter, riskFilter, searchQuery, statusFilter]);

  const allVisibleSelected =
    filteredBusinesses.length > 0 &&
    filteredBusinesses.every((business) => selectedIds.includes(business.id));

  const metrics = [
    {
      label: "Active businesses",
      value: businesses.filter((business) => business.status === "active").length,
      helper: "Healthy accounts currently running",
      icon: CheckCircle2,
      className: "text-success",
    },
    {
      label: "MIRA paused or degraded",
      value: businesses.filter(
        (business) =>
          business.miraStatus === "paused" || business.miraStatus === "degraded",
      ).length,
      helper: "Needs operator review",
      icon: Sparkles,
      className: "text-warning",
    },
    {
      label: "High-risk businesses",
      value: businesses.filter((business) => business.risk === "high").length,
      helper: "Potential churn or billing risk",
      icon: ShieldAlert,
      className: "text-destructive",
    },
    {
      label: "Recent activity",
      value: businesses.filter((business) =>
        business.lastActivity.includes("min"),
      ).length,
      helper: "Accounts active in the last hour",
      icon: Clock3,
      className: "text-primary",
    },
  ];

  const toggleAllVisible = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredBusinesses.map((business) => business.id));
      return;
    }
    setSelectedIds([]);
  };

  const toggleSelected = (businessId: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, businessId] : prev.filter((id) => id !== businessId),
    );
  };

  const handleBulkPlaceholder = (type: "pause" | "flag") => {
    toast.message(
      type === "pause"
        ? `Bulk pause is not wired yet for ${selectedIds.length} businesses.`
        : `Bulk review is not wired yet for ${selectedIds.length} businesses.`,
    );
  };

  const handleConfirmedAction = (event: Event | MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (!pendingAction) return;

    if (pendingAction.type === "flag") {
      toast.message("Risk review still needs its dedicated backend mutation.");
      setPendingAction(null);
      return;
    }

    const nextStatus = pendingAction.type === "pause" ? "paused" : "active";

    startTransition(async () => {
      const result = await updateAdminBusinessMiraStatus(
        pendingAction.businessId,
        nextStatus,
      );

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      setBusinesses((current) =>
        current.map((business) =>
          business.id === pendingAction.businessId
            ? { ...business, miraStatus: result.data.miraStatus }
            : business,
        ),
      );
      toast.success(result.data.message);
      setPendingAction(null);
      router.refresh();
    });
  };

  return (
    <>
      <motion.div
        className="space-y-6"
        initial="initial"
        animate="animate"
        variants={staggerContainer}
      >
        <motion.div
          className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"
          variants={fadeInUp}
        >
          <div>
            <h1 className="text-2xl font-medium text-foreground">{t("title")}</h1>
            <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="px-3 py-1.5 text-xs">
              {t("count", { count: filteredBusinesses.length })}
            </Badge>
            <Button variant="outline" asChild>
              <Link href="/admin/search">
                <ExternalLink className="mr-2 h-4 w-4" />
                Global search
              </Link>
            </Button>
          </div>
        </motion.div>

        <motion.div
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          variants={staggerContainer}
        >
          {metrics.map((metric) => (
            <motion.div
              key={metric.label}
              variants={fadeInUp}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">{metric.label}</p>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {metric.value}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {metric.helper}
                  </p>
                </div>
                <div className="rounded-lg bg-secondary/60 p-2">
                  <metric.icon className={`h-5 w-5 ${metric.className}`} />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          className="rounded-xl border border-border bg-card p-4"
          variants={fadeInUp}
        >
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,180px))]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="trial">Trial</SelectItem>
                <SelectItem value="paused">Paused</SelectItem>
                <SelectItem value="churned">Churned</SelectItem>
              </SelectContent>
            </Select>
            <Select value={planFilter} onValueChange={setPlanFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Plan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All plans</SelectItem>
                <SelectItem value="Trial">Trial</SelectItem>
                <SelectItem value="Starter">Starter</SelectItem>
                <SelectItem value="Pro">Pro</SelectItem>
                <SelectItem value="Enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>
            <Select value={riskFilter} onValueChange={setRiskFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Risk" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All risk levels</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
            <Select value={miraFilter} onValueChange={setMiraFilter}>
              <SelectTrigger>
                <SelectValue placeholder="MIRA status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All MIRA states</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="paused">Paused</SelectItem>
                <SelectItem value="degraded">Degraded</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {selectedIds.length > 0 && (
          <motion.div
            variants={fadeInUp}
              className="flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 lg:flex-row lg:items-center lg:justify-between"
          >
            <div>
              <p className="text-sm font-medium text-foreground">
                Bulk actions
              </p>
              <p className="text-xs text-muted-foreground">
                {selectedIds.length} businesses selected. Single-business actions are wired; bulk mutations still need dedicated endpoints.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={isPending}
                onClick={() => handleBulkPlaceholder("pause")}
              >
                Pause MIRA
              </Button>
              <Button
                variant="outline"
                disabled={isPending}
                onClick={() => handleBulkPlaceholder("flag")}
              >
                Mark for review
              </Button>
              <Button variant="ghost" onClick={() => setSelectedIds([])}>
                Clear selection
              </Button>
            </div>
          </motion.div>
        )}

        <motion.div
          className="overflow-hidden rounded-xl border border-border bg-card"
          variants={fadeInUp}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1320px]">
              <thead>
                <tr className="border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
                  <th className="px-4 py-3 text-left">
                    <Checkbox
                      checked={allVisibleSelected}
                      onCheckedChange={(checked) => toggleAllVisible(Boolean(checked))}
                      aria-label="Select all visible businesses"
                    />
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    {t("table.columns.business")}
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    {t("table.columns.owner")}
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    {t("table.columns.status")}
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    MIRA
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    {t("table.columns.health")}
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                    {t("table.columns.aiResolution")}
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                    {t("table.columns.bookings")}
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                    Messages
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                    {t("table.columns.mrr")}
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                    {t("table.columns.joined")}
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                    {t("table.columns.lastActivity")}
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredBusinesses.map((business, index) => (
                  <motion.tr
                    key={business.id}
                    className="hover:bg-secondary/25"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <td className="px-4 py-4">
                      <Checkbox
                        checked={selectedIds.includes(business.id)}
                        onCheckedChange={(checked) =>
                          toggleSelected(business.id, Boolean(checked))
                        }
                        aria-label={`Select ${business.name}`}
                      />
                    </td>
                    <td className="px-5 py-4">
                      <div>
                        <Link
                          href={`/admin/businesses/${business.id}`}
                          className="text-sm font-medium text-foreground transition-colors hover:text-primary"
                        >
                          {business.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {business.plan} plan
                        </p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div>
                        <p className="text-sm text-foreground">{business.owner}</p>
                        <p className="text-xs text-muted-foreground">
                          {business.email}
                        </p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusClasses[business.status]}`}
                      >
                        {business.status === "paused"
                          ? "paused"
                          : t(`filters.${business.status}`)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            business.miraStatus === "active"
                              ? "bg-success"
                              : business.miraStatus === "paused"
                                ? "bg-warning"
                                : business.miraStatus === "degraded"
                                  ? "bg-destructive"
                                  : "bg-muted-foreground"
                          }`}
                        />
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${miraClasses[business.miraStatus]}`}
                        >
                          {business.miraStatus}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-medium text-foreground">
                            {business.healthScore}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${riskClasses[business.risk]}`}
                          >
                            {t(`risk.${business.risk}`)}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-secondary">
                          <div
                            className={`h-1.5 rounded-full ${
                              business.healthScore >= 85
                                ? "bg-success"
                                : business.healthScore >= 70
                                  ? "bg-warning"
                                  : "bg-destructive"
                            }`}
                            style={{ width: `${business.healthScore}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {business.atRiskReason}
                        </p>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right text-sm font-medium text-foreground">
                      {business.aiResolution}%
                    </td>
                    <td className="px-5 py-4 text-right text-sm text-foreground">
                      {business.bookingsThisMonth.toLocaleString(locale)}
                    </td>
                    <td className="px-5 py-4 text-right text-sm text-foreground">
                      {business.messagesThisMonth.toLocaleString(locale)}
                    </td>
                    <td className="px-5 py-4 text-right text-sm text-foreground">
                      {business.revenue}
                    </td>
                    <td className="px-5 py-4 text-right text-sm text-muted-foreground">
                      {business.joinedAt}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="space-y-1">
                        <p className="text-sm text-foreground">{business.lastActivity}</p>
                        <p className="text-[11px] text-muted-foreground">
                          last customer interaction
                        </p>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem asChild>
                            <Link href={`/admin/businesses/${business.id}`}>
                              {t("actions.viewBusiness")}
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href="/admin/billing">
                              {t("actions.viewDashboard")}
                            </Link>
                          </DropdownMenuItem>
                          {business.miraStatus === "active" ? (
                            <DropdownMenuItem
                              disabled={isPending}
                              onClick={() =>
                                setPendingAction({
                                  businessId: business.id,
                                  type: "pause",
                                  label: business.name,
                                })
                              }
                            >
                              <Pause className="mr-2 h-4 w-4" />
                              Pause MIRA
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              disabled={isPending}
                              onClick={() =>
                                setPendingAction({
                                  businessId: business.id,
                                  type: "resume",
                                  label: business.name,
                                })
                              }
                            >
                              <Play className="mr-2 h-4 w-4" />
                              Resume MIRA
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            disabled={isPending}
                            onClick={() =>
                              setPendingAction({
                                businessId: business.id,
                                type: "flag",
                                label: business.name,
                              })
                            }
                          >
                            <AlertTriangle className="mr-2 h-4 w-4" />
                            Flag for review
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </motion.div>

      <AlertDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.type === "pause"
                ? "Pause MIRA for this business?"
                : pendingAction?.type === "resume"
                  ? "Resume MIRA for this business?"
                  : "Flag this business for operator review?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.label
                ? pendingAction.type === "flag"
                  ? `${pendingAction.label} can be marked for review once the risk-review endpoint is available.`
                  : `${pendingAction.label} will be updated immediately after confirmation.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={(event) => handleConfirmedAction(event)}
            >
              {isPending ? "Saving..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

