"use client";

import {
  Calendar,
  MessageSquare,
  Clock,
  DollarSign,
  TrendingUp,
  LayoutDashboard,
  Users,
  Scissors,
  CreditCard,
  Settings,
  Bot,
  Star,
  FileText,
  BarChart3,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { motion } from "framer-motion";
import Logo from "@/components/Logo";
import { useTranslations } from "next-intl";

const stats = [
  {
    name: "Today's Bookings",
    value: "8",
    change: "+2 from yesterday",
    icon: Calendar,
    trend: "up",
  },
  {
    name: "Active Conversations",
    value: "3",
    change: "2 pending response",
    icon: MessageSquare,
    trend: "neutral",
  },
  {
    name: "Pending Confirmations",
    value: "2",
    change: "Awaiting customer",
    icon: Clock,
    trend: "neutral",
  },
  {
    name: "Today's Revenue",
    value: "$840",
    change: "+12% from last week",
    icon: DollarSign,
    trend: "up",
  },
];

const recentActivity = [
  {
    customer: "Marcus Johnson",
    initials: "MJ",
    action: "Confirmed booking for 2:30 PM",
    time: "5 min ago",
    status: "success",
  },
  {
    customer: "Sarah Lee",
    initials: "SL",
    action: "Requesting to reschedule",
    time: "12 min ago",
    status: "pending",
  },
  {
    customer: "David Kim",
    initials: "DK",
    action: "Payment received — $45",
    time: "28 min ago",
    status: "success",
  },
  {
    customer: "Emily Chen",
    initials: "EC",
    action: "New booking inquiry",
    time: "45 min ago",
    status: "pending",
  },
  {
    customer: "Michael Brown",
    initials: "MB",
    action: "Appointment completed",
    time: "1 hour ago",
    status: "success",
  },
];

const upcomingBookings = [
  {
    customer: "Alex Rivera",
    initials: "AR",
    service: "Haircut + Beard",
    time: "2:00 PM",
    duration: "45 min",
  },
  {
    customer: "Marcus Johnson",
    initials: "MJ",
    service: "Haircut",
    time: "2:30 PM",
    duration: "30 min",
  },
  {
    customer: "James Wilson",
    initials: "JW",
    service: "Full Service",
    time: "3:00 PM",
    duration: "1 hour",
  },
  {
    customer: "Chris Taylor",
    initials: "CT",
    service: "Beard Trim",
    time: "4:00 PM",
    duration: "20 min",
  },
];

const navigation = [
  { name: "Overview", icon: LayoutDashboard, active: true },
  { name: "Conversations", icon: MessageSquare },
  { name: "Bookings", icon: Calendar },
  { name: "Waitlist", icon: Clock },
  { name: "Customers", icon: Users },
  { name: "Team", icon: Users },
  { name: "Performance", icon: BarChart3 },
  { name: "Reviews", icon: Star },
  { name: "Services", icon: Scissors },
  { name: "Payments", icon: CreditCard },
  { name: "Reports", icon: FileText },
];

const secondaryNav = [
  { name: "AI Training", icon: Bot },
  { name: "Settings", icon: Settings },
  { name: "Help", icon: HelpCircle },
];

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
  },
};

export default function DashboardPreview() {
  const t = useTranslations("HomePage");
  const navigationLabels: Record<string, string> = {
    Overview: t("dashboardPreview.navigation.overview"),
    Conversations: t("dashboardPreview.navigation.conversations"),
    Bookings: t("dashboardPreview.navigation.bookings"),
    Waitlist: t("dashboardPreview.navigation.waitlist"),
    Customers: t("dashboardPreview.navigation.customers"),
    Team: t("dashboardPreview.navigation.team"),
    Performance: t("dashboardPreview.navigation.performance"),
    Reviews: t("dashboardPreview.navigation.reviews"),
    Services: t("dashboardPreview.navigation.services"),
    Payments: t("dashboardPreview.navigation.payments"),
    Reports: t("dashboardPreview.navigation.reports"),
    "AI Training": t("dashboardPreview.navigation.aiTraining"),
    Settings: t("dashboardPreview.navigation.settings"),
    Help: t("dashboardPreview.navigation.help"),
  };
  const statLabels: Record<string, string> = {
    "Today's Bookings": t("dashboardPreview.stats.bookings"),
    "Active Conversations": t("dashboardPreview.stats.conversations"),
    "Pending Confirmations": t("dashboardPreview.stats.confirmations"),
    "Today's Revenue": t("dashboardPreview.stats.revenue"),
  };
  const statChangeLabels: Record<string, string> = {
    "+2 from yesterday": t("dashboardPreview.stats.bookingsChange"),
    "2 pending response": t("dashboardPreview.stats.conversationsChange"),
    "Awaiting customer": t("dashboardPreview.stats.confirmationsChange"),
    "+12% from last week": t("dashboardPreview.stats.revenueChange"),
  };
  const bookingLabels: Record<string, string> = {
    "Haircut + Beard": t("dashboardPreview.bookings.haircutBeard"),
    Haircut: t("dashboardPreview.bookings.haircut"),
    "Full Service": t("dashboardPreview.bookings.fullService"),
    "Beard Trim": t("dashboardPreview.bookings.beardTrim"),
    "45 min": t("dashboardPreview.bookings.fortyFiveMin"),
    "30 min": t("dashboardPreview.bookings.thirtyMin"),
    "1 hour": t("dashboardPreview.bookings.oneHour"),
    "20 min": t("dashboardPreview.bookings.twentyMin"),
  };

  return (
    <section className="py-24 md:py-32 bg-card/50 overflow-hidden">
      <div className="container mx-auto px-6">
        <motion.div
          className="text-center mb-16"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
        >
          {/* The Dot */}
          <motion.div
            className="flex justify-center mb-6"
            animate={{ scale: [1, 1.02, 1], opacity: [1, 0.95, 1] }}
            transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
          >
            <Logo size={56} />
          </motion.div>

          <h2 className="text-headline text-foreground mb-4">
            {t("dashboardPreview.headingPrefix")}{" "}
            <span className="gradient-text">
              {t("dashboardPreview.headingHighlight")}
            </span>
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            {t("dashboardPreview.description")}
          </p>
        </motion.div>

        {/* Dashboard mockup - matching real dashboard exactly */}
        <motion.div
          className="max-w-6xl mx-auto"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={fadeInUp}
        >
          <div className="rounded-xl border border-border/50 bg-background shadow-ambient-lg overflow-hidden">
            {/* Browser chrome */}
            <div className="h-10 bg-secondary/50 border-b border-border/50 flex items-center px-4 gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-muted-foreground/20" />
                <div className="w-3 h-3 rounded-full bg-muted-foreground/20" />
                <div className="w-3 h-3 rounded-full bg-muted-foreground/20" />
              </div>
              <div className="flex-1 flex justify-center">
                <div className="h-6 w-64 rounded bg-muted/30 flex items-center justify-center text-xs text-muted-foreground">
                  dashboard.lucien.ai
                </div>
              </div>
            </div>

            {/* Dashboard content */}
            <div className="flex min-h-[550px]">
              {/* Sidebar - matching DashboardLayout */}
              <div className="w-56 border-r border-border/50 hidden md:flex flex-col bg-card/50 relative">
                {/* Background gradient effect */}
                <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />

                {/* Logo */}
                <div className="h-14 flex items-center px-4 border-b border-border/50">
                  <div className="flex items-center gap-2">
                    <Logo size={28} />
                    <span className="text-sm font-medium text-foreground">
                      MIRA
                    </span>
                  </div>
                </div>

                {/* Business selector */}
                <div className="px-3 py-3 border-b border-border/50">
                  <div className="flex items-center justify-between px-2.5 py-2 rounded-md bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-xs">
                    <span className="truncate text-foreground">
                      {t("dashboardPreview.businessName")}
                    </span>
                  </div>
                </div>

                {/* Main navigation */}
                <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
                  {navigation.map((item) => (
                    <div
                      key={item.name}
                      className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs transition-all ${
                        item.active
                          ? "bg-gradient-to-r from-primary/15 to-accent/10 text-foreground border-l-2 border-primary"
                          : "text-muted-foreground hover:bg-secondary/50"
                      }`}
                    >
                      <item.icon size={14} strokeWidth={1.5} />
                      {navigationLabels[item.name] ?? item.name}
                    </div>
                  ))}
                </nav>

                {/* Secondary navigation */}
                <div className="px-3 py-3 border-t border-border/50 space-y-0.5">
                  {secondaryNav.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs text-muted-foreground hover:bg-secondary/50"
                    >
                      <item.icon size={14} strokeWidth={1.5} />
                      {navigationLabels[item.name] ?? item.name}
                    </div>
                  ))}
                </div>

                {/* User section */}
                <div className="px-3 py-3 border-t border-border/50">
                  <div className="flex items-center gap-2.5 px-2.5 py-1.5">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-xs text-foreground">
                      J
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">
                        John Doe
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        john@example.com
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Main content - matching Overview page */}
              <div className="flex-1 p-5 bg-background overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="font-medium text-foreground">
                      {t("dashboardPreview.overview")}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {t("dashboardPreview.overviewDescription")}
                    </p>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-primary to-accent animate-pulse" />
                    <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent font-medium">
                      {t("dashboardPreview.lucienActive")}
                    </span>
                  </div>
                </div>

                {/* Stats grid - matching real dashboard */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
                  {stats.map((stat) => (
                    <div
                      key={stat.name}
                      className="p-3.5 rounded-lg bg-card border border-border/50 hover:border-primary/30 transition-colors group"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center group-hover:from-primary/20 group-hover:to-accent/20 transition-colors">
                          <stat.icon
                            className="w-4 h-4 text-primary"
                            strokeWidth={1.5}
                          />
                        </div>
                        {stat.trend === "up" && (
                          <div className="flex items-center gap-0.5 text-primary text-[10px]">
                            <TrendingUp size={10} />
                          </div>
                        )}
                      </div>
                      <p className="text-lg font-medium text-foreground mb-0.5">
                        {stat.value}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {statLabels[stat.name] ?? stat.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {statChangeLabels[stat.change] ?? stat.change}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Activity and Bookings - matching real dashboard */}
                <div className="grid lg:grid-cols-2 gap-4 mb-4">
                  {/* Recent Activity */}
                  <div className="rounded-lg border border-border/50 bg-card overflow-hidden">
                    <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
                      <h4 className="text-xs font-medium text-foreground flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-primary to-accent" />
                        {t("dashboardPreview.recentActivity")}
                      </h4>
                      <button className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">
                        {t("dashboardPreview.viewAll")}
                      </button>
                    </div>
                    <div className="divide-y divide-border/50">
                      {recentActivity.slice(0, 4).map((activity, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary/30 transition-colors"
                        >
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center text-[10px] font-medium text-foreground flex-shrink-0">
                            {activity.initials}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] text-foreground truncate">
                              {activity.customer}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {activity.action}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div
                              className={`w-1.5 h-1.5 rounded-full mb-0.5 ml-auto ${
                                activity.status === "success"
                                  ? "bg-primary"
                                  : "bg-warning"
                              }`}
                            />
                            <p className="text-[10px] text-muted-foreground">
                              {activity.time}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Upcoming Bookings */}
                  <div className="rounded-lg border border-border/50 bg-card overflow-hidden">
                    <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
                      <h4 className="text-xs font-medium text-foreground flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-primary to-accent" />
                        {t("dashboardPreview.upcomingToday")}
                      </h4>
                      <button className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">
                        {t("dashboardPreview.viewCalendar")}
                      </button>
                    </div>
                    <div className="divide-y divide-border/50">
                      {upcomingBookings.slice(0, 4).map((booking, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary/30 transition-colors"
                        >
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center text-[10px] font-medium text-foreground flex-shrink-0">
                            {booking.initials}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] text-foreground truncate">
                              {booking.customer}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {bookingLabels[booking.service] ??
                                booking.service}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-[11px] font-medium text-foreground">
                              {booking.time}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {bookingLabels[booking.duration] ??
                                booking.duration}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Weekly Stats - matching real dashboard */}
                <div className="rounded-lg bg-gradient-to-r from-card via-card to-card border border-border/50 p-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-primary/5 to-transparent rounded-full pointer-events-none" />

                  <div className="flex items-center gap-2 mb-3 relative">
                    <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                      <Sparkles className="w-3 h-3 text-primary" />
                    </div>
                    <h4 className="text-xs font-medium text-foreground">
                      {t("dashboardPreview.thisWeek")}
                    </h4>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative">
                    {[
                      {
                        value: "47",
                        label: t("dashboardPreview.weekly.appointments"),
                      },
                      {
                        value: "128",
                        label: t("dashboardPreview.weekly.messages"),
                      },
                      {
                        value: "94%",
                        label: t("dashboardPreview.weekly.resolution"),
                      },
                      {
                        value: "$3,240",
                        label: t("dashboardPreview.weekly.revenue"),
                      },
                    ].map((stat) => (
                      <div key={stat.label}>
                        <p className="text-base font-medium bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                          {stat.value}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
