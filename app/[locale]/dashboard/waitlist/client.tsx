"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  Search,
  Plus,
  Clock,
  Phone,
  MessageSquare,
  UserCheck,
  UserX,
  MoreVertical,
  ChevronUp,
  ChevronDown,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { ApiWaitlistEntry, WaitlistStatus } from "@/types/waitlist";
import {
  getWaitlist,
  addToWaitlist,
  updateWaitlistStatus,
  updateWaitlistOrder,
} from "@/actions/waitlist-actions";
import { getCustomers } from "@/actions/customer-actions";
import { getServices } from "@/actions/service-actions";
import { getTeamMembers } from "@/actions/team-members-actions";
import type { ApiCustomer } from "@/types/customer";
import type { ApiService } from "@/types/service";
import type { ApiTeamMember } from "@/types/team-member";
import { toast } from "sonner";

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

const statusColors: Record<WaitlistStatus, string> = {
  waiting: "bg-warning/10 text-warning",
  notified: "bg-primary/10 text-primary",
  booked: "bg-success/10 text-success",
  expired: "bg-destructive/10 text-destructive",
};

function getResultErrorMessage(result: unknown): string | null {
  if (!result || typeof result !== "object" || !("error" in result)) {
    return null;
  }

  return typeof result.error === "string" ? result.error : "Something went wrong.";
}

function getCustomerName(entry: ApiWaitlistEntry, fallback: string): string {
  const c = entry.customer;
  if (c && typeof c === "object" && "name" in c)
    return (c as { name?: string }).name ?? fallback;
  return fallback;
}

function getCustomerPhone(entry: ApiWaitlistEntry): string {
  const c = entry.customer;
  if (c && typeof c === "object" && "mobile_number" in c)
    return (c as { mobile_number?: string }).mobile_number ?? "";
  return "";
}

function getServiceName(entry: ApiWaitlistEntry): string {
  const s = entry.service;
  if (s && typeof s === "object" && "name" in s)
    return (s as { name?: string }).name ?? "";
  return "";
}

function getProviderName(entry: ApiWaitlistEntry): string | null {
  const p = entry.provider;
  if (!p || typeof p !== "object") return null;
  if ("name" in p) return (p as { name?: string }).name ?? null;
  return null;
}

const formatTime = (isoString: string, locale: string) => {
  return new Date(isoString).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
  });
};

export interface WaitlistClientProps {
  data: ApiWaitlistEntry[];
  availableCustomers?: ApiCustomer[];
  availableServices?: ApiService[];
  availableTeamMembers?: ApiTeamMember[];
  onAddEntry?: (input: {
    customer: string;
    service: string;
    provider?: string;
  }) => Promise<ApiWaitlistEntry | void>;
  onUpdateEntryStatus?: (
    id: string,
    status: WaitlistStatus,
  ) => Promise<ApiWaitlistEntry | void>;
  onUpdateEntryOrder?: (id: string, order: number) => Promise<void>;
}

function Waitlist({
  data = [],
  availableCustomers,
  availableServices,
  availableTeamMembers,
  onAddEntry,
  onUpdateEntryStatus,
  onUpdateEntryOrder,
}: WaitlistClientProps) {
  const t = useTranslations("DashboardWaitlist");
  const locale = useLocale();
  const initialList = Array.isArray(data) ? data : [];
  const [waitlist, setWaitlist] = useState<ApiWaitlistEntry[]>(initialList);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newEntry, setNewEntry] = useState({
    customer: "",
    service: "",
    provider: "" as string,
  });
  const NO_PROVIDER = "__none__";
  const [customers, setCustomers] = useState<ApiCustomer[]>([]);
  const [services, setServices] = useState<ApiService[]>([]);
  const [teamMembers, setTeamMembers] = useState<ApiTeamMember[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);
  const [isUpdatingOrder, setIsUpdatingOrder] = useState<string | null>(null);

  useEffect(() => {
    const list = Array.isArray(data) ? data : [];
    setWaitlist(list);
  }, [data]);

  useEffect(() => {
    if (!isAddDialogOpen) return;
    if (availableCustomers && availableServices && availableTeamMembers) {
      setCustomers(availableCustomers);
      setServices(availableServices);
      setTeamMembers(availableTeamMembers);
      return;
    }
    (async () => {
      const [custRes, svcRes, teamRes] = await Promise.all([
        getCustomers(),
        getServices(),
        getTeamMembers(),
      ]);
      if ("data" in custRes && Array.isArray(custRes.data))
        setCustomers(custRes.data as ApiCustomer[]);
      if ("data" in svcRes && Array.isArray(svcRes.data))
        setServices(svcRes.data as ApiService[]);
      if ("data" in teamRes && Array.isArray(teamRes.data))
        setTeamMembers(teamRes.data as ApiTeamMember[]);
    })();
  }, [availableCustomers, availableServices, availableTeamMembers, isAddDialogOpen]);

  const filteredWaitlist = waitlist.filter((entry) => {
    const name = getCustomerName(entry, t("fallback.unknown")).toLowerCase();
    const phone = getCustomerPhone(entry);
    const q = searchQuery.toLowerCase();
    return name.includes(q) || phone.includes(searchQuery);
  });

  const activeWaitlist = filteredWaitlist.filter((e) =>
    ["waiting", "notified", "booked"].includes(e.status),
  );

  const moveUp = async (entry: ApiWaitlistEntry) => {
    const index = activeWaitlist.findIndex((e) => e._id === entry._id);
    if (index <= 0) return;
    const newOrder = index - 1;
    setIsUpdatingOrder(entry._id);
    const result = onUpdateEntryOrder
      ? await onUpdateEntryOrder(entry._id, newOrder)
      : await updateWaitlistOrder(entry._id, newOrder);
    setIsUpdatingOrder(null);
    const errorMessage = getResultErrorMessage(result);
    if (errorMessage) {
      toast.error(errorMessage);
      return;
    }
    if (onUpdateEntryOrder) {
      setWaitlist((prev) => {
        const next = [...prev];
        const currentIndex = next.findIndex((item) => item._id === entry._id);
        if (currentIndex < 0) return prev;
        const [moved] = next.splice(currentIndex, 1);
        next.splice(newOrder, 0, moved);
        return next.map((item, index) => ({ ...item, order: index + 1 }));
      });
    } else {
      const listRes = await getWaitlist();
      if ("data" in listRes) {
        setWaitlist(Array.isArray(listRes.data) ? listRes.data : []);
      }
    }
    toast.success(t("toast.orderUpdated"));
  };

  const moveDown = async (entry: ApiWaitlistEntry) => {
    const index = activeWaitlist.findIndex((e) => e._id === entry._id);
    if (index < 0 || index >= activeWaitlist.length - 1) return;
    const newOrder = index + 1;
    setIsUpdatingOrder(entry._id);
    const result = onUpdateEntryOrder
      ? await onUpdateEntryOrder(entry._id, newOrder)
      : await updateWaitlistOrder(entry._id, newOrder);
    setIsUpdatingOrder(null);
    const errorMessage = getResultErrorMessage(result);
    if (errorMessage) {
      toast.error(errorMessage);
      return;
    }
    if (onUpdateEntryOrder) {
      setWaitlist((prev) => {
        const next = [...prev];
        const currentIndex = next.findIndex((item) => item._id === entry._id);
        if (currentIndex < 0) return prev;
        const [moved] = next.splice(currentIndex, 1);
        next.splice(newOrder, 0, moved);
        return next.map((item, index) => ({ ...item, order: index + 1 }));
      });
    } else {
      const listRes = await getWaitlist();
      if ("data" in listRes) {
        setWaitlist(Array.isArray(listRes.data) ? listRes.data : []);
      }
    }
    toast.success(t("toast.orderUpdated"));
  };

  const handleUpdateStatus = async (id: string, status: WaitlistStatus) => {
    setIsUpdatingStatus(id);
    const result = onUpdateEntryStatus
      ? await onUpdateEntryStatus(id, status)
      : await updateWaitlistStatus(id, status);
    setIsUpdatingStatus(null);
    const errorMessage = getResultErrorMessage(result);
    if (errorMessage) {
      toast.error(errorMessage);
      return;
    }
    setWaitlist((prev) =>
      prev.map((e) =>
        e._id === id
          ? {
              ...e,
              status:
                result && typeof result === "object" && "status" in result
                  ? ((result.status as WaitlistStatus | undefined) ?? status)
                  : result &&
                    typeof result === "object" &&
                    "data" in result &&
                    result.data &&
                    typeof result.data === "object" &&
                    "status" in result.data
                      ? ((result.data.status as WaitlistStatus | undefined) ?? status)
                  : status,
            }
          : e,
      ),
    );
    toast.success(t("toast.statusUpdated"));
  };

  const addEntry = async () => {
    if (!newEntry.customer || !newEntry.service) {
      toast.error(t("toast.selectCustomerAndService"));
      return;
    }
    setIsAdding(true);
    const result = onAddEntry
      ? await onAddEntry({
          customer: newEntry.customer,
          service: newEntry.service,
          provider:
            newEntry.provider && newEntry.provider !== NO_PROVIDER
              ? newEntry.provider
              : undefined,
        })
      : await addToWaitlist({
      customer: newEntry.customer,
      service: newEntry.service,
      provider:
        newEntry.provider && newEntry.provider !== NO_PROVIDER
          ? newEntry.provider
          : undefined,
    });
    setIsAdding(false);
    const addErrorMessage = getResultErrorMessage(result);
    if (addErrorMessage) {
      toast.error(addErrorMessage);
      return;
    }
    if (result && typeof result === "object" && "_id" in result) {
      setWaitlist((prev) => [...prev, result as ApiWaitlistEntry]);
    } else if (result && typeof result === "object" && "data" in result && result.data) {
      setWaitlist((prev) => [...prev, result.data]);
    }
    setIsAddDialogOpen(false);
    setNewEntry({ customer: "", service: "", provider: "" });
    toast.success(t("toast.added"));
  };

  const expiredCount = waitlist.filter((e) => e.status === "expired").length;
  const bookedCount = activeWaitlist.filter(
    (e) => e.status === "booked",
  ).length;

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      {/* Header */}
      <motion.div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        variants={fadeInUp}
      >
        <div>
          <h1 className="text-2xl font-medium text-foreground">{t("heading")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("description")}
          </p>
        </div>
        <Button
          onClick={() => setIsAddDialogOpen(true)}
          className="bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
        >
          <Plus size={18} className="mr-2" />
          {t("actions.addToWaitlist")}
        </Button>
      </motion.div>

      {/* Stats */}
      <motion.div
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
        variants={staggerContainer}
      >
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            {activeWaitlist.filter((e) => e.status === "waiting").length}
          </div>
          <p className="text-sm text-muted-foreground">{t("stats.currentlyWaiting")}</p>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium text-foreground">
            {activeWaitlist.filter((e) => e.status === "notified").length}
          </div>
          <p className="text-sm text-muted-foreground">{t("stats.notified")}</p>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium text-success">{bookedCount}</div>
          <p className="text-sm text-muted-foreground">{t("stats.booked")}</p>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium text-destructive">
            {expiredCount}
          </div>
          <p className="text-sm text-muted-foreground">{t("stats.expired")}</p>
        </motion.div>
      </motion.div>

      {/* Search */}
      <motion.div className="relative max-w-md" variants={fadeInUp}>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder={t("searchPlaceholder")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </motion.div>

      {/* Waitlist */}
      <motion.div className="space-y-3" variants={staggerContainer}>
        {activeWaitlist.length === 0 ? (
          <motion.div
            className="bg-card rounded-xl border border-border p-12 text-center"
            variants={fadeInUp}
          >
            <Clock className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              {t("empty.title")}
            </h3>
            <p className="text-muted-foreground">
              {t("empty.description")}
            </p>
          </motion.div>
        ) : (
          activeWaitlist.map((entry, index) => (
            <motion.div
              key={entry._id}
              className="bg-card rounded-xl border border-border p-4 sm:p-5 hover:border-primary/30 transition-all"
              variants={fadeInUp}
              whileHover={{ y: -2 }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Position & reorder */}
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center">
                    <button
                      onClick={() => moveUp(entry)}
                      disabled={index === 0 || isUpdatingOrder === entry._id}
                      className="p-1 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                    >
                      <ChevronUp size={16} />
                    </button>
                    <span className="text-lg font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent w-6 text-center">
                      {index + 1}
                    </span>
                    <button
                      onClick={() => moveDown(entry)}
                      disabled={
                        index === activeWaitlist.length - 1 ||
                        isUpdatingOrder === entry._id
                      }
                      className="p-1 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                    >
                      <ChevronDown size={16} />
                    </button>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center text-sm text-primary">
                    {getCustomerName(entry, t("fallback.unknown"))
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                </div>

                {/* Customer Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-medium text-foreground">
                      {getCustomerName(entry, t("fallback.unknown"))}
                    </h3>
                    <Badge className={statusColors[entry.status]}>
                      {t(`status.${entry.status}`)}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {getServiceName(entry)}
                    {(() => {
                      const providerName = getProviderName(entry);
                      return providerName
                        ? t("withProvider", { provider: providerName })
                        : "";
                    })()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("addedAt", {
                      time: entry.createdAt
                        ? formatTime(entry.createdAt, locale)
                        : "--",
                    })}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleUpdateStatus(entry._id, "notified")}
                    disabled={isUpdatingStatus === entry._id}
                    title={t("titles.notifyCustomer")}
                    className="hover:border-primary/50"
                  >
                    <Bell size={16} />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleUpdateStatus(entry._id, "booked")}
                    disabled={isUpdatingStatus === entry._id}
                    title={t("titles.markBooked")}
                    className="hover:border-success/50"
                  >
                    <UserCheck size={16} />
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreVertical size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() =>
                          window.open(`tel:${getCustomerPhone(entry)}`)
                        }
                      >
                        <Phone size={14} className="mr-2" />
                        {t("actions.call")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          window.open(`sms:${getCustomerPhone(entry)}`)
                        }
                      >
                        <MessageSquare size={14} className="mr-2" />
                        {t("actions.text")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleUpdateStatus(entry._id, "expired")}
                        className="text-destructive"
                      >
                        <UserX size={14} className="mr-2" />
                        {t("actions.markExpired")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              {entry.note && (
                <p className="text-sm text-muted-foreground mt-3 pt-3 border-t border-border">
                  {t("note", { note: entry.note })}
                </p>
              )}
            </motion.div>
          ))
        )}
      </motion.div>

      {/* Add Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("dialog.title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>{t("dialog.customer")}</Label>
                <Select
                  value={newEntry.customer}
                  onValueChange={(v) =>
                    setNewEntry({ ...newEntry, customer: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("dialog.selectCustomer")} />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c._id} value={c._id}>
                        {c.name} {c.mobile_number ? `(${c.mobile_number})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>{t("dialog.service")}</Label>
                <Select
                  value={newEntry.service}
                  onValueChange={(v) =>
                    setNewEntry({ ...newEntry, service: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("dialog.selectService")} />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>{t("dialog.provider")}</Label>
                <Select
                  value={newEntry.provider || NO_PROVIDER}
                  onValueChange={(v) =>
                    setNewEntry({ ...newEntry, provider: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("dialog.anyProvider")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_PROVIDER}>{t("dialog.anyProvider")}</SelectItem>
                    {teamMembers.map((m) => {
                      const name =
                        m.user && typeof m.user === "object"
                          ? (m.user as { name?: string }).name
                          : (m as { name?: string }).name;
                      return (
                        <SelectItem key={m._id} value={m._id}>
                          {name ?? m._id}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              {t("actions.cancel")}
            </Button>
            <Button
              onClick={addEntry}
              disabled={!newEntry.customer || !newEntry.service || isAdding}
              className="bg-gradient-to-r from-primary to-accent"
            >
              {isAdding ? t("actions.adding") : t("actions.addToWaitlist")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

export default Waitlist;
