"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  Download,
  Calendar,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Scissors,
  BarChart3,
  PieChart as PieChartIcon,
  FileText,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";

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

const revenueData = [
  { month: "Jan", revenue: 12400, appointments: 245, newCustomers: 32 },
  { month: "Feb", revenue: 14200, appointments: 278, newCustomers: 41 },
  { month: "Mar", revenue: 15800, appointments: 312, newCustomers: 38 },
  { month: "Apr", revenue: 14600, appointments: 289, newCustomers: 29 },
  { month: "May", revenue: 16900, appointments: 334, newCustomers: 45 },
  { month: "Jun", revenue: 18200, appointments: 356, newCustomers: 52 },
  { month: "Jul", revenue: 17500, appointments: 342, newCustomers: 48 },
  { month: "Aug", revenue: 19100, appointments: 378, newCustomers: 55 },
  { month: "Sep", revenue: 18800, appointments: 365, newCustomers: 51 },
  { month: "Oct", revenue: 20200, appointments: 398, newCustomers: 58 },
  { month: "Nov", revenue: 21500, appointments: 425, newCustomers: 62 },
  { month: "Dec", revenue: 19800, appointments: 389, newCustomers: 49 },
];

const serviceBreakdown = [
  { name: "Haircut", value: 45, revenue: 54000 },
  { name: "Haircut + Beard", value: 30, revenue: 42000 },
  { name: "Full Service", value: 15, revenue: 27000 },
  { name: "Beard Trim", value: 10, revenue: 8000 },
];

const dailyData = [
  { day: "Mon", appointments: 28, revenue: 1540 },
  { day: "Tue", appointments: 32, revenue: 1760 },
  { day: "Wed", appointments: 35, revenue: 1925 },
  { day: "Thu", appointments: 38, revenue: 2090 },
  { day: "Fri", appointments: 42, revenue: 2310 },
  { day: "Sat", appointments: 52, revenue: 2860 },
  { day: "Sun", appointments: 18, revenue: 990 },
];

const topServices = [
  { name: "Classic Haircut", bookings: 892, revenue: 35680, growth: 12 },
  { name: "Haircut + Beard", bookings: 654, revenue: 45780, growth: 8 },
  { name: "Full Service", bookings: 423, revenue: 31725, growth: 15 },
  { name: "Beard Trim", bookings: 312, revenue: 8112, growth: -3 },
  { name: "Hot Towel Shave", bookings: 198, revenue: 9900, growth: 22 },
];

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
];

export default function Reports() {
  const t = useTranslations("DashboardReports");
  const [selectedPeriod, setSelectedPeriod] = useState("this-year");
  const [activeTab, setActiveTab] = useState("overview");
  const chartConfig = {
    revenue: { label: t("chartLabels.revenue"), color: "hsl(var(--primary))" },
    appointments: {
      label: t("chartLabels.appointments"),
      color: "hsl(var(--accent))",
    },
    newCustomers: {
      label: t("chartLabels.newCustomers"),
      color: "hsl(var(--success))",
    },
  };

  const totalRevenue = revenueData.reduce((sum, d) => sum + d.revenue, 0);
  const totalAppointments = revenueData.reduce(
    (sum, d) => sum + d.appointments,
    0
  );
  const totalNewCustomers = revenueData.reduce(
    (sum, d) => sum + d.newCustomers,
    0
  );
  const avgTicket = Math.round(totalRevenue / totalAppointments);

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
        <div className="flex flex-wrap items-center gap-3">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="this-week">{t("periods.thisWeek")}</SelectItem>
              <SelectItem value="this-month">{t("periods.thisMonth")}</SelectItem>
              <SelectItem value="this-quarter">
                {t("periods.thisQuarter")}
              </SelectItem>
              <SelectItem value="this-year">{t("periods.thisYear")}</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="hover:border-primary/50 transition-colors"
          >
            <Download size={16} className="mr-2" />
            {t("actions.export")}
          </Button>
          <Button
            variant="outline"
            className="hover:border-primary/50 transition-colors"
          >
            <Mail size={16} className="mr-2" />
            {t("actions.schedule")}
          </Button>
        </div>
      </motion.div>

      {/* Key Metrics */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        variants={staggerContainer}
      >
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
              <DollarSign size={20} className="text-primary" />
            </div>
          </div>
          <div className="text-2xl font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            ${totalRevenue.toLocaleString()}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-muted-foreground">
              {t("metrics.totalRevenue")}
            </span>
            <span className="text-xs text-success flex items-center">
              <TrendingUp size={12} className="mr-1" />
              +14.5%
            </span>
          </div>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-accent/20 to-accent/5 flex items-center justify-center">
              <Calendar size={20} className="text-accent" />
            </div>
          </div>
          <div className="text-2xl font-medium text-foreground">
            {totalAppointments.toLocaleString()}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-muted-foreground">
              {t("metrics.appointments")}
            </span>
            <span className="text-xs text-success flex items-center">
              <TrendingUp size={12} className="mr-1" />
              +8.2%
            </span>
          </div>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-success/20 to-success/5 flex items-center justify-center">
              <Users size={20} className="text-success" />
            </div>
          </div>
          <div className="text-2xl font-medium text-foreground">
            {totalNewCustomers}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-muted-foreground">
              {t("metrics.newCustomers")}
            </span>
            <span className="text-xs text-success flex items-center">
              <TrendingUp size={12} className="mr-1" />
              +23.1%
            </span>
          </div>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-warning/20 to-warning/5 flex items-center justify-center">
              <Scissors size={20} className="text-warning" />
            </div>
          </div>
          <div className="text-2xl font-medium text-foreground">
            ${avgTicket}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-muted-foreground">
              {t("metrics.avgTicket")}
            </span>
            <span className="text-xs text-success flex items-center">
              <TrendingUp size={12} className="mr-1" />
              +5.8%
            </span>
          </div>
        </motion.div>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={fadeInUp}>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full sm:w-auto grid grid-cols-3 sm:flex bg-secondary/50">
            <TabsTrigger value="overview" className="gap-2">
              <BarChart3 size={16} />
              <span className="hidden sm:inline">{t("tabs.overview")}</span>
            </TabsTrigger>
            <TabsTrigger value="services" className="gap-2">
              <PieChartIcon size={16} />
              <span className="hidden sm:inline">{t("tabs.services")}</span>
            </TabsTrigger>
            <TabsTrigger value="trends" className="gap-2">
              <TrendingUp size={16} />
              <span className="hidden sm:inline">{t("tabs.trends")}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6 space-y-6">
            {/* Revenue Chart */}
            <motion.div
              className="bg-card rounded-xl border border-border p-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <h3 className="text-lg font-medium text-foreground mb-4">
                {t("charts.revenueOverview")}
              </h3>
              <ChartContainer config={chartConfig} className="h-72 w-full">
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient
                      id="revenueGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="hsl(var(--primary))"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="hsl(var(--primary))"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                  />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="hsl(var(--primary))"
                    fill="url(#revenueGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
            </motion.div>

            {/* Daily Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <motion.div
                className="bg-card rounded-xl border border-border p-5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
              >
                <h3 className="text-lg font-medium text-foreground mb-4">
                  {t("charts.dailyPerformance")}
                </h3>
                <ChartContainer config={chartConfig} className="h-64 w-full">
                  <BarChart data={dailyData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(var(--border))"
                    />
                    <XAxis
                      dataKey="day"
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <YAxis
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar
                      dataKey="appointments"
                      fill="hsl(var(--primary))"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ChartContainer>
              </motion.div>
              <motion.div
                className="bg-card rounded-xl border border-border p-5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.15 }}
              >
                <h3 className="text-lg font-medium text-foreground mb-4">
                  {t("charts.customerGrowth")}
                </h3>
                <ChartContainer config={chartConfig} className="h-64 w-full">
                  <LineChart data={revenueData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(var(--border))"
                    />
                    <XAxis
                      dataKey="month"
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <YAxis
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="monotone"
                      dataKey="newCustomers"
                      stroke="hsl(var(--success))"
                      strokeWidth={2}
                      dot={{ fill: "hsl(var(--success))" }}
                    />
                  </LineChart>
                </ChartContainer>
              </motion.div>
            </div>
          </TabsContent>

          <TabsContent value="services" className="mt-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pie Chart */}
              <motion.div
                className="bg-card rounded-xl border border-border p-5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <h3 className="text-lg font-medium text-foreground mb-4">
                  {t("charts.serviceDistribution")}
                </h3>
                <ChartContainer config={chartConfig} className="h-72 w-full">
                  <PieChart>
                    <Pie
                      data={serviceBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {serviceBreakdown.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ChartContainer>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  {serviceBreakdown.map((service, index) => (
                    <div key={service.name} className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      />
                      <span className="text-sm text-muted-foreground">
                        {service.name}
                      </span>
                      <span className="text-sm font-medium text-foreground ml-auto">
                        {service.value}%
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Top Services Table */}
              <motion.div
                className="bg-card rounded-xl border border-border p-5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.05 }}
              >
                <h3 className="text-lg font-medium text-foreground mb-4">
                  {t("charts.topServices")}
                </h3>
                <div className="space-y-4">
                  {topServices.map((service, index) => (
                    <motion.div
                      key={service.name}
                      className="flex items-center gap-4"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <span className="text-lg font-medium text-muted-foreground w-6">
                        {index + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">
                          {service.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {t("serviceBookings", { count: service.bookings })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-foreground">
                          ${service.revenue.toLocaleString()}
                        </p>
                        <p
                          className={`text-xs flex items-center justify-end ${
                            service.growth >= 0
                              ? "text-success"
                              : "text-destructive"
                          }`}
                        >
                          {service.growth >= 0 ? (
                            <TrendingUp size={12} className="mr-1" />
                          ) : (
                            <TrendingDown size={12} className="mr-1" />
                          )}
                          {Math.abs(service.growth)}%
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>
          </TabsContent>

          <TabsContent value="trends" className="mt-6 space-y-6">
            {/* Appointments vs Revenue */}
            <motion.div
              className="bg-card rounded-xl border border-border p-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <h3 className="text-lg font-medium text-foreground mb-4">
                {t("charts.appointmentsVsRevenue")}
              </h3>
              <ChartContainer config={chartConfig} className="h-72 w-full">
                <LineChart data={revenueData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                  />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis
                    yAxisId="left"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="revenue"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--primary))" }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="appointments"
                    stroke="hsl(var(--accent))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--accent))" }}
                  />
                </LineChart>
              </ChartContainer>
            </motion.div>

            {/* Quick Reports */}
            <motion.div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              variants={staggerContainer}
            >
              {[
                {
                  title: t("quickReports.dailySummary.title"),
                  description: t("quickReports.dailySummary.description"),
                },
                {
                  title: t("quickReports.staffPerformance.title"),
                  description: t("quickReports.staffPerformance.description"),
                },
                {
                  title: t("quickReports.customerInsights.title"),
                  description: t("quickReports.customerInsights.description"),
                },
                {
                  title: t("quickReports.serviceAnalysis.title"),
                  description: t("quickReports.serviceAnalysis.description"),
                },
                {
                  title: t("quickReports.financialReport.title"),
                  description: t("quickReports.financialReport.description"),
                },
                {
                  title: t("quickReports.marketingRoi.title"),
                  description: t("quickReports.marketingRoi.description"),
                },
              ].map((report, index) => (
                <motion.button
                  key={report.title}
                  className="p-5 rounded-xl border border-border bg-card text-left hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all"
                  variants={fadeInUp}
                  whileHover={{ y: -2 }}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <FileText size={20} className="text-primary" />
                    <h4 className="font-medium text-foreground">
                      {report.title}
                    </h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {report.description}
                  </p>
                </motion.button>
              ))}
            </motion.div>
          </TabsContent>
        </Tabs>
      </motion.div>
    </motion.div>
  );
}
