"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  Star,
  Clock,
  DollarSign,
  Users,
  Calendar,
  Award,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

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

interface StaffMember {
  id: number;
  name: string;
  role: string;
  avatar: string;
  metrics: {
    totalRevenue: number;
    revenueChange: number;
    totalAppointments: number;
    appointmentsChange: number;
    avgRating: number;
    ratingChange: number;
    avgServiceTime: number;
    serviceTimeChange: number;
    clientRetention: number;
    retentionChange: number;
    productSales: number;
    productivity: number;
  };
  weeklyRevenue: { day: string; revenue: number }[];
  serviceBreakdown: { name: string; count: number; revenue: number }[];
}

const staffMembers: StaffMember[] = [
  {
    id: 1,
    name: "James Wilson",
    role: "Senior Barber",
    avatar: "JW",
    metrics: {
      totalRevenue: 8450,
      revenueChange: 12.5,
      totalAppointments: 156,
      appointmentsChange: 8.3,
      avgRating: 4.9,
      ratingChange: 0.1,
      avgServiceTime: 32,
      serviceTimeChange: -2,
      clientRetention: 85,
      retentionChange: 5,
      productSales: 1240,
      productivity: 92,
    },
    weeklyRevenue: [
      { day: "Mon", revenue: 1200 },
      { day: "Tue", revenue: 980 },
      { day: "Wed", revenue: 1450 },
      { day: "Thu", revenue: 1100 },
      { day: "Fri", revenue: 1680 },
      { day: "Sat", revenue: 2040 },
    ],
    serviceBreakdown: [
      { name: "Haircut", count: 78, revenue: 3120 },
      { name: "Haircut + Beard", count: 52, revenue: 3640 },
      { name: "Beard Trim", count: 26, revenue: 690 },
    ],
  },
  {
    id: 2,
    name: "Maria Garcia",
    role: "Stylist",
    avatar: "MG",
    metrics: {
      totalRevenue: 7280,
      revenueChange: 8.2,
      totalAppointments: 142,
      appointmentsChange: 5.1,
      avgRating: 4.8,
      ratingChange: 0,
      avgServiceTime: 38,
      serviceTimeChange: 1,
      clientRetention: 78,
      retentionChange: 3,
      productSales: 980,
      productivity: 88,
    },
    weeklyRevenue: [
      { day: "Mon", revenue: 980 },
      { day: "Tue", revenue: 1100 },
      { day: "Wed", revenue: 1200 },
      { day: "Thu", revenue: 1350 },
      { day: "Fri", revenue: 1450 },
      { day: "Sat", revenue: 1200 },
    ],
    serviceBreakdown: [
      { name: "Haircut", count: 62, revenue: 2480 },
      { name: "Full Service", count: 45, revenue: 3375 },
      { name: "Styling", count: 35, revenue: 1425 },
    ],
  },
  {
    id: 3,
    name: "Mike Chen",
    role: "Barber",
    avatar: "MC",
    metrics: {
      totalRevenue: 5890,
      revenueChange: -2.4,
      totalAppointments: 118,
      appointmentsChange: -4.2,
      avgRating: 4.6,
      ratingChange: -0.1,
      avgServiceTime: 35,
      serviceTimeChange: 3,
      clientRetention: 68,
      retentionChange: -2,
      productSales: 420,
      productivity: 75,
    },
    weeklyRevenue: [
      { day: "Mon", revenue: 780 },
      { day: "Tue", revenue: 890 },
      { day: "Wed", revenue: 920 },
      { day: "Thu", revenue: 1050 },
      { day: "Fri", revenue: 1120 },
      { day: "Sat", revenue: 1130 },
    ],
    serviceBreakdown: [
      { name: "Haircut", count: 68, revenue: 2720 },
      { name: "Haircut + Beard", count: 32, revenue: 2240 },
      { name: "Beard Trim", count: 18, revenue: 430 },
    ],
  },
];

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(var(--muted-foreground))",
];

export default function StaffPerformance() {
  const t = useTranslations("DashboardPerformance");
  const [selectedPeriod, setSelectedPeriod] = useState("this-month");
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(
    staffMembers[0]
  );
  const chartConfig = {
    revenue: {
      label: t("chartLabels.revenue"),
      color: "hsl(var(--primary))",
    },
    appointments: {
      label: t("chartLabels.appointments"),
      color: "hsl(var(--accent))",
    },
  };

  const teamTotals = {
    revenue: staffMembers.reduce((sum, s) => sum + s.metrics.totalRevenue, 0),
    appointments: staffMembers.reduce(
      (sum, s) => sum + s.metrics.totalAppointments,
      0
    ),
    avgRating:
      staffMembers.reduce((sum, s) => sum + s.metrics.avgRating, 0) /
      staffMembers.length,
    productSales: staffMembers.reduce(
      (sum, s) => sum + s.metrics.productSales,
      0
    ),
  };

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
          <h1 className="text-2xl font-medium text-foreground">
            {t("heading")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("description")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">{t("periods.today")}</SelectItem>
              <SelectItem value="this-week">{t("periods.thisWeek")}</SelectItem>
              <SelectItem value="this-month">{t("periods.thisMonth")}</SelectItem>
              <SelectItem value="this-quarter">
                {t("periods.thisQuarter")}
              </SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="hover:border-primary/50 transition-colors"
          >
            <Filter size={16} className="mr-2" />
            {t("actions.filters")}
          </Button>
        </div>
      </motion.div>

      {/* Team Overview Stats */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        variants={staggerContainer}
      >
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <DollarSign size={18} className="text-primary" />
            <span className="text-sm text-muted-foreground">
              {t("metrics.teamRevenue")}
            </span>
          </div>
          <div className="text-2xl font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            ${teamTotals.revenue.toLocaleString()}
          </div>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Calendar size={18} className="text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {t("metrics.totalAppointments")}
            </span>
          </div>
          <div className="text-2xl font-medium text-foreground">
            {teamTotals.appointments}
          </div>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Star size={18} className="text-primary fill-primary" />
            <span className="text-sm text-muted-foreground">
              {t("metrics.avgTeamRating")}
            </span>
          </div>
          <div className="text-2xl font-medium text-foreground">
            {teamTotals.avgRating.toFixed(1)}
          </div>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Award size={18} className="text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {t("metrics.productSales")}
            </span>
          </div>
          <div className="text-2xl font-medium text-foreground">
            ${teamTotals.productSales.toLocaleString()}
          </div>
        </motion.div>
      </motion.div>

      {/* Staff Leaderboard */}
      <motion.div
        className="bg-card rounded-xl border border-border overflow-hidden"
        variants={fadeInUp}
      >
        <div className="p-5 border-b border-border">
          <h2 className="text-lg font-medium text-foreground">
            {t("leaderboard.title")}
          </h2>
        </div>
        <div className="divide-y divide-border">
          {staffMembers
            .sort((a, b) => b.metrics.totalRevenue - a.metrics.totalRevenue)
            .map((staff, index) => (
              <motion.button
                key={staff.id}
                className={`w-full p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-secondary/30 transition-colors text-left ${
                  selectedStaff?.id === staff.id
                    ? "bg-gradient-to-r from-primary/5 to-transparent"
                    : ""
                }`}
                onClick={() => setSelectedStaff(staff)}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 text-primary font-medium">
                    {index + 1}
                  </div>
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center text-sm text-primary">
                    {staff.avatar}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{staff.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {staff.role}
                    </p>
                  </div>
                </div>
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 ml-0 sm:ml-8">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("metrics.revenue")}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        ${staff.metrics.totalRevenue.toLocaleString()}
                      </span>
                      <span
                        className={`text-xs flex items-center ${
                          staff.metrics.revenueChange >= 0
                            ? "text-success"
                            : "text-destructive"
                        }`}
                      >
                        {staff.metrics.revenueChange >= 0 ? (
                          <TrendingUp size={12} />
                        ) : (
                          <TrendingDown size={12} />
                        )}
                        {Math.abs(staff.metrics.revenueChange)}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("metrics.appointments")}
                    </p>
                    <span className="font-medium text-foreground">
                      {staff.metrics.totalAppointments}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("metrics.rating")}
                    </p>
                    <div className="flex items-center gap-1">
                      <Star size={14} className="text-primary fill-primary" />
                      <span className="font-medium text-foreground">
                        {staff.metrics.avgRating}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("metrics.retention")}
                    </p>
                    <span className="font-medium text-foreground">
                      {staff.metrics.clientRetention}%
                    </span>
                  </div>
                </div>
              </motion.button>
            ))}
        </div>
      </motion.div>

      {/* Selected Staff Details */}
      {selectedStaff && (
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Weekly Revenue Chart */}
          <div className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors">
            <h3 className="text-lg font-medium text-foreground mb-4">
              {t("charts.weeklyRevenue", { name: selectedStaff.name })}
            </h3>
            <ChartContainer config={chartConfig} className="h-64 w-full">
              <BarChart data={selectedStaff.weeklyRevenue}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="day"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey="revenue"
                  fill="hsl(var(--primary))"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </div>

          {/* Service Breakdown */}
          <div className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors">
            <h3 className="text-lg font-medium text-foreground mb-4">
              {t("charts.serviceBreakdown")}
            </h3>
            <div className="space-y-4">
              {selectedStaff.serviceBreakdown.map((service, index) => (
                <motion.div
                  key={service.name}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-foreground">
                      {service.name}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {t("serviceSessions", {
                        count: service.count,
                        revenue: service.revenue,
                      })}
                    </span>
                  </div>
                  <Progress
                    value={
                      (service.revenue / selectedStaff.metrics.totalRevenue) *
                      100
                    }
                    className="h-2"
                  />
                </motion.div>
              ))}
            </div>
          </div>

          {/* Detailed Metrics */}
          <div className="bg-card rounded-xl border border-border p-5 lg:col-span-2 hover:border-primary/30 transition-colors">
            <h3 className="text-lg font-medium text-foreground mb-4">
              {t("details.title")}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="p-4 rounded-lg bg-gradient-to-br from-primary/10 to-transparent">
                <div className="flex items-center gap-2 mb-2">
                  <Clock size={16} className="text-primary" />
                  <span className="text-xs text-muted-foreground">
                    {t("metrics.avgServiceTime")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-medium text-foreground">
                    {selectedStaff.metrics.avgServiceTime}m
                  </span>
                  <span
                    className={`text-xs ${
                      selectedStaff.metrics.serviceTimeChange <= 0
                        ? "text-success"
                        : "text-destructive"
                    }`}
                  >
                    {selectedStaff.metrics.serviceTimeChange >= 0 ? "+" : ""}
                    {selectedStaff.metrics.serviceTimeChange}m
                  </span>
                </div>
              </div>
              <div className="p-4 rounded-lg bg-secondary/30">
                <div className="flex items-center gap-2 mb-2">
                  <Users size={16} className="text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {t("metrics.clientRetention")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-medium text-foreground">
                    {selectedStaff.metrics.clientRetention}%
                  </span>
                  <span
                    className={`text-xs ${
                      selectedStaff.metrics.retentionChange >= 0
                        ? "text-success"
                        : "text-destructive"
                    }`}
                  >
                    {selectedStaff.metrics.retentionChange >= 0 ? "+" : ""}
                    {selectedStaff.metrics.retentionChange}%
                  </span>
                </div>
              </div>
              <div className="p-4 rounded-lg bg-secondary/30">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign size={16} className="text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {t("metrics.productSales")}
                  </span>
                </div>
                <span className="text-xl font-medium text-foreground">
                  ${selectedStaff.metrics.productSales}
                </span>
              </div>
              <div className="p-4 rounded-lg bg-secondary/30">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp size={16} className="text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {t("metrics.productivity")}
                  </span>
                </div>
                <span className="text-xl font-medium text-foreground">
                  {selectedStaff.metrics.productivity}%
                </span>
              </div>
              <div className="p-4 rounded-lg bg-secondary/30">
                <div className="flex items-center gap-2 mb-2">
                  <Star size={16} className="text-primary fill-primary" />
                  <span className="text-xs text-muted-foreground">
                    {t("metrics.avgRating")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-medium text-foreground">
                    {selectedStaff.metrics.avgRating}
                  </span>
                  <span
                    className={`text-xs ${
                      selectedStaff.metrics.ratingChange >= 0
                        ? "text-success"
                        : "text-destructive"
                    }`}
                  >
                    {selectedStaff.metrics.ratingChange >= 0 ? "+" : ""}
                    {selectedStaff.metrics.ratingChange}
                  </span>
                </div>
              </div>
              <div className="p-4 rounded-lg bg-secondary/30">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar size={16} className="text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {t("metrics.appointments")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-medium text-foreground">
                    {selectedStaff.metrics.totalAppointments}
                  </span>
                  <span
                    className={`text-xs ${
                      selectedStaff.metrics.appointmentsChange >= 0
                        ? "text-success"
                        : "text-destructive"
                    }`}
                  >
                    {selectedStaff.metrics.appointmentsChange >= 0 ? "+" : ""}
                    {selectedStaff.metrics.appointmentsChange}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
