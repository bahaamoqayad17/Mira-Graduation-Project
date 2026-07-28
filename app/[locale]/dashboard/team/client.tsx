"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type { ApiTeamMember } from "@/types/team-member";
import type { ApiService, ApiServiceCategory } from "@/types/service";
import {
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
  getTeamMemberAvailability,
  updateTeamMemberAvailability,
} from "@/actions/team-members-actions";
import {
  Search,
  MoreHorizontal,
  Mail,
  Calendar,
  Clock,
  Star,
  Edit2,
  Trash2,
  UserPlus,
  Scissors,
  CalendarDays,
  LayoutGrid,
  QrCode,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TeamScheduleTab from "./TeamScheduleTab";
import TeamAvailabilityTab from "./TeamAvailabilityTab";
import TeamMemberDetailDialog from "./TeamMemberDetailDialog";
import TeamMemberFormDialog from "./TeamMemberFormDialog";
import TeamAvailabilityDialog from "./TeamAvailabilityDialog";
import type { Break, DaySchedule, TeamMemberSchedule } from "./types";
import { toast } from "sonner";
import FeedbackLinkModal from "@/components/dashboard/FeedbackLinkModal";
import { createProviderFeedbackToken } from "@/actions/feedback-actions";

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

const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  avatar?: string;
  status: string;
  hireDate: string;
  rating: number;
  totalBookings: number;
  revenue: number;
  workingDays: string[];
  workingHours: { start: string; end: string };
  services: string[];
  serviceIds: string[];
  isBookableProvider: boolean;
  providerDisplayName: string;
  bookingPriority: number;
  bio: string;
  availability?: Record<string, DaySchedule>;
}

type MemberFormState = {
  name: string;
  email: string;
  mobile_number: string;
  role: string;
  status: string;
  isBookableProvider: boolean;
  providerDisplayName: string;
  serviceIds: string[];
  bookingPriority: string;
};

type ServiceGroup = ApiServiceCategory & {
  isSynthetic?: boolean;
  services: ApiService[];
};

const UNCATEGORIZED_ID = "__uncategorized";

const getCategoryId = (
  category?: ApiService["category"],
): string | undefined => {
  if (!category) return undefined;
  if (typeof category === "string") return category;
  return category._id;
};

const emptyMemberForm: MemberFormState = {
  name: "",
  email: "",
  mobile_number: "",
  role: "staff",
  status: "active",
  isBookableProvider: true,
  providerDisplayName: "",
  serviceIds: [],
  bookingPriority: "10",
};

const DAY_UI_TO_API: Record<string, string> = {
  Mon: "monday",
  Tue: "tuesday",
  Wed: "wednesday",
  Thu: "thursday",
  Fri: "friday",
  Sat: "saturday",
  Sun: "sunday",
};
const DAY_API_TO_UI: Record<string, string> = Object.fromEntries(
  Object.entries(DAY_UI_TO_API).map(([k, v]) => [v, k]),
);

function apiToDisplay(m: ApiTeamMember): TeamMember {
  const user = m.user ?? {};
  const serviceIds = Array.isArray(m.serviceIds) ? m.serviceIds : [];
  return {
    id: m._id,
    name: (user as { name?: string }).name ?? "",
    email: (user as { email?: string }).email ?? "",
    phone: (user as { mobile_number?: string }).mobile_number ?? "",
    role: m.role ?? "staff",
    status: (m.status as string) ?? "active",
    hireDate: "",
    rating: 0,
    totalBookings: m.totalBookings ?? 0,
    revenue: m.totalRevenue ?? 0,
    workingDays: [],
    workingHours: { start: "09:00", end: "18:00" },
    services: serviceIds,
    serviceIds,
    isBookableProvider: m.isBookableProvider ?? true,
    providerDisplayName:
      m.providerDisplayName ?? (user as { name?: string }).name ?? "",
    bookingPriority: m.bookingPriority ?? 10,
    bio: "",
  };
}

const generateTimeSlots = () => {
  const slots: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let min = 0; min < 60; min += 30) {
      slots.push(
        `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`,
      );
    }
  }
  return slots;
};

const timeSlots = generateTimeSlots();

const roleColors: Record<string, string> = {
  barber: "bg-primary/10 text-primary border-primary/20",
  stylist: "bg-accent/10 text-accent border-accent/20",
  manager: "bg-success/10 text-success border-success/20",
  receptionist: "bg-muted text-muted-foreground border-border",
  owner: "bg-primary/10 text-primary border-primary/20",
  admin: "bg-accent/10 text-accent border-accent/20",
  staff: "bg-muted text-muted-foreground border-border",
};
const getRoleColor = (role: string) =>
  roleColors[role] ?? "bg-muted text-muted-foreground border-border";

const statusColors: Record<string, string> = {
  active: "bg-success/10 text-success",
  inactive: "bg-muted text-muted-foreground",
  "on-leave": "bg-warning/10 text-warning",
};
const getStatusColor = (status: string) =>
  statusColors[status] ?? "bg-muted text-muted-foreground";

const defaultMemberSchedule: Record<string, DaySchedule> = {
  Mon: {
    enabled: true,
    openTime: "09:00",
    closeTime: "18:00",
    breaks: [{ id: "1", name: "Lunch", startTime: "12:00", endTime: "13:00" }],
  },
  Tue: {
    enabled: true,
    openTime: "09:00",
    closeTime: "18:00",
    breaks: [{ id: "1", name: "Lunch", startTime: "12:00", endTime: "13:00" }],
  },
  Wed: {
    enabled: true,
    openTime: "09:00",
    closeTime: "18:00",
    breaks: [{ id: "1", name: "Lunch", startTime: "12:00", endTime: "13:00" }],
  },
  Thu: {
    enabled: true,
    openTime: "09:00",
    closeTime: "18:00",
    breaks: [{ id: "1", name: "Lunch", startTime: "12:00", endTime: "13:00" }],
  },
  Fri: {
    enabled: true,
    openTime: "09:00",
    closeTime: "18:00",
    breaks: [{ id: "1", name: "Lunch", startTime: "12:00", endTime: "13:00" }],
  },
  Sat: { enabled: false, openTime: "10:00", closeTime: "16:00", breaks: [] },
  Sun: { enabled: false, openTime: "10:00", closeTime: "14:00", breaks: [] },
};

const ROLE_OPTIONS = [
  { value: "barber", label: "Barber" },
  { value: "stylist", label: "Stylist" },
  { value: "manager", label: "Manager" },
  { value: "receptionist", label: "Receptionist" },
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "staff", label: "Staff" },
];

const toAbsoluteUrl = (url: string) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${window.location.origin}${url.startsWith("/") ? url : `/${url}`}`;
};

export default function Team({
  data = [],
  services = [],
  categories = [],
}: {
  data: ApiTeamMember[];
  services: ApiService[];
  categories: ApiServiceCategory[];
}) {
  const t = useTranslations("DashboardTeam");
  const locale = useLocale();
  const router = useRouter();
  const initialMembers = useMemo(
    () => (Array.isArray(data) ? data.map(apiToDisplay) : []),
    [data],
  );
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  const formatDuration = (minutes: number) =>
    t("duration.minutes", { count: minutes });
  const getRoleLabel = (role: string) => t(`roles.${role}`);
  const getStatusLabel = (status: string) =>
    status === "on-leave" ? t("statuses.onLeave") : t(`statuses.${status}`);
  const serviceNameById = useMemo(() => {
    const map = new Map<string, string>();

    for (const service of services) {
      map.set(service._id, service.name);
    }

    return map;
  }, [services]);
  const serviceGroups = useMemo<ServiceGroup[]>(() => {
    const map = new Map<string, ServiceGroup>();

    for (const category of categories) {
      map.set(category._id, {
        ...category,
        isSynthetic: false,
        services: [],
      });
    }

    for (const service of services) {
      const categoryId = getCategoryId(service.category) || UNCATEGORIZED_ID;

      if (!map.has(categoryId)) {
        map.set(categoryId, {
          _id: categoryId,
          name:
            categoryId === UNCATEGORIZED_ID
              ? t("categories.uncategorized")
              : typeof service.category === "object" && service.category?.name
                ? service.category.name
                : t("categories.category"),
          isSynthetic: categoryId === UNCATEGORIZED_ID,
          services: [],
        });
      }

      map.get(categoryId)?.services.push(service);
    }

    return Array.from(map.values())
      .map((group) => ({
        ...group,
        services: [...group.services].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      }))
      .sort((a, b) => {
        if (a._id === UNCATEGORIZED_ID) return 1;
        if (b._id === UNCATEGORIZED_ID) return -1;
        return a.name.localeCompare(b.name);
      });
  }, [services, categories, t]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(initialMembers);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [isMemberFormOpen, setIsMemberFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState("members");
  const [isAvailabilityDialogOpen, setIsAvailabilityDialogOpen] =
    useState(false);
  const [editingMemberAvailability, setEditingMemberAvailability] =
    useState<TeamMember | null>(null);
  const [memberAvailability, setMemberAvailability] = useState<
    Record<string, DaySchedule>
  >(defaultMemberSchedule);
  const [isMemberSubmitting, setIsMemberSubmitting] = useState(false);
  const [isAvailabilityLoading, setIsAvailabilityLoading] = useState(false);
  const [isAvailabilitySaving, setIsAvailabilitySaving] = useState(false);
  const [memberForm, setMemberForm] =
    useState<MemberFormState>(emptyMemberForm);
  const [feedbackLinkModalOpen, setFeedbackLinkModalOpen] = useState(false);
  const [feedbackLink, setFeedbackLink] = useState("");
  const [feedbackLinkTitle, setFeedbackLinkTitle] =
    useState(t("feedback.defaultTitle"));
  const [isGeneratingFeedbackLink, setIsGeneratingFeedbackLink] =
    useState(false);

  const openCreateMemberForm = () => {
    setEditingMember(null);
    setMemberForm(emptyMemberForm);
    setIsMemberFormOpen(true);
  };

  const openEditMemberForm = (member: TeamMember) => {
    setEditingMember(member);
    setSelectedMember(null);
    setMemberForm({
      name: member.name,
      email: member.email,
      mobile_number: member.phone,
      role: member.role,
      status: member.status,
      isBookableProvider: member.isBookableProvider,
      providerDisplayName: member.providerDisplayName || member.name,
      serviceIds: member.serviceIds,
      bookingPriority: String(member.bookingPriority),
    });
    setIsMemberFormOpen(true);
  };

  const updateMemberForm = <K extends keyof MemberFormState>(
    key: K,
    value: MemberFormState[K],
  ) => {
    setMemberForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleServiceSelection = (serviceId: string) => {
    setMemberForm((prev) => {
      const selected = new Set(prev.serviceIds);

      if (selected.has(serviceId)) {
        selected.delete(serviceId);
      } else {
        selected.add(serviceId);
      }

      return { ...prev, serviceIds: Array.from(selected) };
    });
  };

  const toggleCategoryServices = (categoryServices: ApiService[]) => {
    const categoryServiceIds = categoryServices.map((service) => service._id);

    setMemberForm((prev) => {
      const selected = new Set(prev.serviceIds);
      const allSelected = categoryServiceIds.every((id) => selected.has(id));

      for (const id of categoryServiceIds) {
        if (allSelected) {
          selected.delete(id);
        } else {
          selected.add(id);
        }
      }

      return { ...prev, serviceIds: Array.from(selected) };
    });
  };

  const addBreakToMember = (day: string) => {
    const newBreak: Break = {
      id: Date.now().toString(),
      name: t("availability.breakDefaultName"),
      startTime: "12:00",
      endTime: "12:30",
    };
    setMemberAvailability((prev) => ({
      ...prev,
      [day]: { ...prev[day], breaks: [...(prev[day].breaks || []), newBreak] },
    }));
  };

  const removeBreakFromMember = (day: string, breakId: string) => {
    setMemberAvailability((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        breaks: prev[day].breaks.filter((b) => b.id !== breakId),
      },
    }));
  };

  const updateMemberBreak = (
    day: string,
    breakId: string,
    field: keyof Break,
    value: string,
  ) => {
    setMemberAvailability((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        breaks: prev[day].breaks.map((b) =>
          b.id === breakId ? { ...b, [field]: value } : b,
        ),
      },
    }));
  };

  const handleSaveMember = async () => {
    if (
      !memberForm.name.trim() ||
      !memberForm.email.trim() ||
      !memberForm.mobile_number.trim()
    ) {
      toast.error(t("toasts.requiredFields"));
      return;
    }

    const bookingPriority = Number(memberForm.bookingPriority);
    if (!Number.isFinite(bookingPriority) || bookingPriority < 0) {
      toast.error(t("toasts.bookingPriorityPositive"));
      return;
    }

    setIsMemberSubmitting(true);
    try {
      const payload = {
        name: memberForm.name.trim(),
        email: memberForm.email.trim(),
        mobile_number: memberForm.mobile_number.trim(),
        role: memberForm.role,
        isBookableProvider: memberForm.isBookableProvider,
        providerDisplayName:
          memberForm.providerDisplayName.trim() || memberForm.name.trim(),
        serviceIds: memberForm.serviceIds,
        bookingPriority,
      };

      const result = editingMember
        ? await updateTeamMember(editingMember.id, {
            ...payload,
            status: memberForm.status,
          })
        : await createTeamMember(payload);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      if (result.data) {
        const savedMember = apiToDisplay(result.data as ApiTeamMember);

        setTeamMembers((prev) =>
          editingMember
            ? prev.map((member) =>
                member.id === editingMember.id ? savedMember : member,
              )
            : [...prev, savedMember],
        );

        setMemberForm(emptyMemberForm);
        setEditingMember(null);
        setIsMemberFormOpen(false);
        router.refresh();
        toast.success(
          editingMember ? t("toasts.memberUpdated") : t("toasts.memberAdded"),
        );
      }
    } finally {
      setIsMemberSubmitting(false);
    }
  };

  const handleRemoveMember = async (member: TeamMember) => {
    try {
      const result = await deleteTeamMember(member.id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setTeamMembers((prev) => prev.filter((m) => m.id !== member.id));
      setSelectedMember(null);
      router.refresh();
      toast.success(t("toasts.memberRemoved"));
    } catch {
      toast.error(t("toasts.removeFailed"));
    }
  };

  const handleGenerateProviderFeedbackLink = async (member: TeamMember) => {
    setFeedbackLink("");
    setFeedbackLinkTitle(t("feedback.memberTitle", { name: member.name }));
    setFeedbackLinkModalOpen(true);
    setIsGeneratingFeedbackLink(true);

    const result = await createProviderFeedbackToken({
      providerMemberId: member.id,
      source: "qr_code",
    });

    setIsGeneratingFeedbackLink(false);

    if ("error" in result) {
      toast.error(result.error);
      setFeedbackLinkModalOpen(false);
      return;
    }

    setFeedbackLink(toAbsoluteUrl(result.data.url));
  };

  const handleOpenAvailability = async (
    member: TeamMember | TeamMemberSchedule,
  ) => {
    const fullMember =
      teamMembers.find((m) => m.id === member.id) ?? (member as TeamMember);
    setEditingMemberAvailability(fullMember);
    setIsAvailabilityDialogOpen(true);
    setIsAvailabilityLoading(true);
    setMemberAvailability(defaultMemberSchedule);
    try {
      const result = await getTeamMemberAvailability(member.id);
      if (
        result.data &&
        result.data !== null &&
        Array.isArray((result.data as { weekly?: unknown[] }).weekly)
      ) {
        const weekly = (
          result.data as {
            weekly: {
              day: string;
              enabled?: boolean;
              startTime: string;
              endTime: string;
              breaks?: { label: string; startTime: string; endTime: string }[];
            }[];
          }
        ).weekly;
        const schedule: Record<string, DaySchedule> = {
          ...defaultMemberSchedule,
        };
        weekly.forEach((d) => {
          const dayKey = DAY_API_TO_UI[d.day] ?? d.day;
          schedule[dayKey] = {
            enabled: d.enabled ?? true,
            openTime: d.startTime ?? "09:00",
            closeTime: d.endTime ?? "18:00",
            breaks: (d.breaks ?? []).map((b, i) => ({
              id: String(i),
              name: b.label ?? t("availability.breakDefaultName"),
              startTime: b.startTime,
              endTime: b.endTime,
            })),
          };
        });
        setMemberAvailability(schedule);
      }
    } catch {
      toast.error(t("toasts.loadAvailabilityFailed"));
    } finally {
      setIsAvailabilityLoading(false);
    }
  };

  const memberAvailabilityToWeekly = (): {
    day: string;
    enabled: boolean;
    startTime: string;
    endTime: string;
    breaks: { label: string; startTime: string; endTime: string }[];
  }[] => {
    return daysOfWeek.map((dayKey) => {
      const s = memberAvailability[dayKey] ?? defaultMemberSchedule[dayKey];
      return {
        day: DAY_UI_TO_API[dayKey] ?? dayKey.toLowerCase(),
        enabled: s?.enabled ?? false,
        startTime: s?.openTime ?? "09:00",
        endTime: s?.closeTime ?? "18:00",
        breaks: (s?.breaks ?? []).map((b) => ({
          label: b.name,
          startTime: b.startTime,
          endTime: b.endTime,
        })),
      };
    });
  };

  const handleSaveAvailability = async () => {
    if (!editingMemberAvailability) return;
    setIsAvailabilitySaving(true);
    try {
      const result = await updateTeamMemberAvailability(
        editingMemberAvailability.id,
        { weekly: memberAvailabilityToWeekly() },
      );
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(
        t("toasts.availabilityUpdated", {
          name: editingMemberAvailability.name,
        }),
      );
      setIsAvailabilityDialogOpen(false);
      setEditingMemberAvailability(null);
      router.refresh();
    } catch {
      toast.error(t("toasts.saveAvailabilityFailed"));
    } finally {
      setIsAvailabilitySaving(false);
    }
  };

  const filteredMembers = teamMembers.filter((member) => {
    const matchesSearch =
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "all" || member.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const stats = {
    total: teamMembers.length,
    active: teamMembers.filter((m) => m.status === "active").length,
    avgRating:
      teamMembers.length > 0
        ? (
            teamMembers.reduce((acc, m) => acc + m.rating, 0) /
            teamMembers.length
          ).toFixed(1)
        : "0",
    totalRevenue: teamMembers.reduce((acc, m) => acc + m.revenue, 0),
  };

  // Transform data for calendar view
  const calendarTeamMembers = teamMembers.map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    avatar: m.avatar,
    workingDays: m.workingDays,
    workingHours: m.workingHours,
  }));

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <FeedbackLinkModal
        open={feedbackLinkModalOpen}
        onOpenChange={setFeedbackLinkModalOpen}
        title={feedbackLinkTitle}
        description={t("feedback.description")}
        url={feedbackLink}
        isLoading={isGeneratingFeedbackLink}
      />
      {/* Header */}
      <motion.div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        variants={fadeInUp}
      >
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{t("heading")}</h1>
          <p className="text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <Button
          onClick={openCreateMemberForm}
          className="bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          {t("actions.addTeamMember")}
        </Button>
      </motion.div>

      {/* Stats */}
      <motion.div
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
        variants={staggerContainer}
      >
        <motion.div
          className="p-4 bg-card rounded-xl border border-border hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <p className="text-sm text-muted-foreground">{t("stats.totalMembers")}</p>
          <p className="text-2xl font-semibold text-foreground">
            {stats.total}
          </p>
        </motion.div>
        <motion.div
          className="p-4 bg-card rounded-xl border border-border hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <p className="text-sm text-muted-foreground">{t("stats.activeNow")}</p>
          <p className="text-2xl font-semibold text-success">{stats.active}</p>
        </motion.div>
        <motion.div
          className="p-4 bg-card rounded-xl border border-border hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <p className="text-sm text-muted-foreground">{t("stats.avgRating")}</p>
          <p className="text-2xl font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-1">
            <Star className="w-5 h-5 fill-current text-primary" />
            {stats.avgRating}
          </p>
        </motion.div>
        <motion.div
          className="p-4 bg-card rounded-xl border border-border hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <p className="text-sm text-muted-foreground">{t("stats.teamRevenue")}</p>
          <p className="text-2xl font-semibold text-foreground">
            {formatCurrency(stats.totalRevenue)}
          </p>
        </motion.div>
      </motion.div>

      {/* Tabs for Members/Calendar/Availability */}
      <motion.div variants={fadeInUp}>
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <TabsList className="bg-secondary/50">
              <TabsTrigger value="members" className="gap-2">
                <LayoutGrid className="w-4 h-4" />
                {t("tabs.members")}
              </TabsTrigger>
              <TabsTrigger value="calendar" className="gap-2">
                <CalendarDays className="w-4 h-4" />
                {t("tabs.schedule")}
              </TabsTrigger>
              <TabsTrigger value="availability" className="gap-2">
                <Clock className="w-4 h-4" />
                {t("tabs.availability")}
              </TabsTrigger>
            </TabsList>

            {activeTab === "members" && (
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder={t("searchPlaceholder")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder={t("filters.rolePlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("filters.allRoles")}</SelectItem>
                    <SelectItem value="barber">{t("filters.barbers")}</SelectItem>
                    <SelectItem value="stylist">{t("filters.stylists")}</SelectItem>
                    <SelectItem value="manager">{t("filters.managers")}</SelectItem>
                    <SelectItem value="receptionist">{t("filters.receptionists")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <TabsContent value="members" className="mt-0">
            {/* Team Grid */}
            <motion.div
              className="grid md:grid-cols-2 lg:grid-cols-3 gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {filteredMembers.map((member, index) => (
                <motion.div
                  key={member.id}
                  className="p-5 bg-card rounded-xl border border-border hover:border-primary/30 transition-all group cursor-pointer"
                  onClick={() => setSelectedMember(member)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: index * 0.05,
                    ease: [0.25, 0.1, 0.25, 1],
                  }}
                  whileHover={{ y: -2 }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-12 h-12 border-2 border-border group-hover:border-primary/30 transition-colors">
                        <AvatarImage src={member.avatar} />
                        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/10 text-foreground">
                          {member.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {member.name}
                        </h3>
                        <Badge
                          variant="outline"
                          className={roleColors[member.role]}
                        >
                          {getRoleLabel(member.role)}
                        </Badge>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        asChild
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditMemberForm(member);
                          }}
                        >
                          <Edit2 className="w-4 h-4 mr-2" />
                          {t("actions.editProfile")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveTab("calendar");
                          }}
                        >
                          <Calendar className="w-4 h-4 mr-2" />
                          {t("actions.viewSchedule")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            handleGenerateProviderFeedbackLink(member);
                          }}
                          disabled={isGeneratingFeedbackLink}
                        >
                          <QrCode className="w-4 h-4 mr-2" />
                          {t("actions.providerFeedbackLink")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveMember(member);
                          }}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          {t("actions.remove")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="w-4 h-4" />
                      {member.email}
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      {member.workingHours.start} - {member.workingHours.end}
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Scissors className="w-4 h-4" />
                      <span className="truncate">
                        {member.isBookableProvider
                          ? member.serviceIds.length > 0
                            ? t("services.selectedServices", {
                                count: member.serviceIds.length,
                              })
                            : t("services.allServices")
                          : t("services.notBookable")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-border">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-primary fill-primary" />
                        <span className="font-medium text-foreground">
                          {member.rating}
                        </span>
                      </div>
                      <Badge className={getStatusColor(member.status)}>
                        {getStatusLabel(member.status)}
                      </Badge>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </TabsContent>

          <TabsContent value="calendar" className="mt-0">
            <TeamScheduleTab teamMembers={calendarTeamMembers} />
          </TabsContent>

          <TabsContent value="availability" className="mt-0 space-y-6">
            <TeamAvailabilityTab
              teamMembers={teamMembers}
              onEditAvailability={handleOpenAvailability}
              getRoleColor={getRoleColor}
            />
          </TabsContent>
        </Tabs>
      </motion.div>

      <TeamMemberDetailDialog
        selectedMember={selectedMember}
        formatCurrency={formatCurrency}
        getRoleLabel={getRoleLabel}
        getStatusLabel={getStatusLabel}
        getStatusColor={getStatusColor}
        getRoleColor={getRoleColor}
        serviceNameById={serviceNameById}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedMember(null);
          }
        }}
        onEditMember={openEditMemberForm}
      />

      <TeamMemberFormDialog
        open={isMemberFormOpen}
        editingMember={editingMember}
        isMemberSubmitting={isMemberSubmitting}
        memberForm={memberForm}
        roleOptions={ROLE_OPTIONS}
        serviceGroups={serviceGroups}
        onOpenChange={(open) => {
          setIsMemberFormOpen(open);
          if (!open) {
            setEditingMember(null);
            setMemberForm(emptyMemberForm);
          }
        }}
        onUpdateMemberForm={updateMemberForm}
        onToggleServiceSelection={toggleServiceSelection}
        onToggleCategoryServices={toggleCategoryServices}
        onSaveMember={handleSaveMember}
        getRoleLabel={getRoleLabel}
        formatDuration={formatDuration}
        formatCurrency={formatCurrency}
      />

      <TeamAvailabilityDialog
        open={isAvailabilityDialogOpen}
        editingMemberAvailability={editingMemberAvailability}
        memberAvailability={memberAvailability}
        daysOfWeek={daysOfWeek}
        timeSlots={timeSlots}
        isAvailabilitySaving={isAvailabilitySaving}
        isAvailabilityLoading={isAvailabilityLoading}
        onOpenChange={setIsAvailabilityDialogOpen}
        setMemberAvailability={setMemberAvailability}
        addBreakToMember={addBreakToMember}
        removeBreakFromMember={removeBreakFromMember}
        updateMemberBreak={updateMemberBreak}
        handleSaveAvailability={handleSaveAvailability}
      />
    </motion.div>
  );
}
