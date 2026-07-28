"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { motion } from "framer-motion";
import NotificationCenter from "@/components/dashboard/NotificationCenter";
import {
  LayoutDashboard,
  MessageSquare,
  Calendar,
  Users,
  Scissors,
  CreditCard,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Bot,
  Clock,
  Star,
  Shield,
  LifeBuoy,
  Sparkles,
} from "lucide-react";
import Logo from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import type { ApiProfileUser } from "@/types/auth";
import type { ApiBusiness } from "@/types/business";
import { logout } from "@/actions/auth-actions";
import type { LucideIcon } from "lucide-react";
import { isActiveRoute } from "@/lib/routing/is-active-route";
import { DASHBOARD_EXACT_ROUTES } from "@/lib/routing/routes";

type DashboardNavItem = {
  key: string;
  href: string;
  icon: LucideIcon;
  label?: string;
};

const defaultNavigation: DashboardNavItem[] = [
  { key: "overview", href: "/dashboard", icon: LayoutDashboard },
  {
    key: "conversations",
    href: "/dashboard/conversations",
    icon: MessageSquare,
  },
  { key: "bookings", href: "/dashboard/bookings", icon: Calendar },
  { key: "waitlist", href: "/dashboard/waitlist", icon: Clock },
  { key: "customers", href: "/dashboard/customers", icon: Users },
  { key: "team", href: "/dashboard/team", icon: Users },
  // { name: "Performance", href: "/dashboard/performance", icon: BarChart3 },
  // { name: "Reviews", href: "/dashboard/reviews", icon: Star },
  { key: "services", href: "/dashboard/services", icon: Scissors },
  { key: "payments", href: "/dashboard/payments", icon: CreditCard },
  // { name: "Reports", href: "/dashboard/reports", icon: FileText },
];

const defaultSecondaryNav: DashboardNavItem[] = [
  { key: "exploreMira", href: "/dashboard/explore-mira", icon: Sparkles },
  { key: "aiTraining", href: "/dashboard/ai-training", icon: Bot },
  { key: "myAvailability", href: "/dashboard/availability", icon: Clock },
  { key: "feedback", href: "/dashboard/feedback", icon: Star },
  { key: "supportTickets", href: "/dashboard/support-tickets", icon: LifeBuoy },
  { key: "settings", href: "/dashboard/settings", icon: Settings },
  // { name: "Help", href: "/dashboard/help", icon: HelpCircle },
];

const DashboardLayout = ({
  business,
  user,
  children,
  navigationItems = defaultNavigation,
  secondaryNavigationItems = defaultSecondaryNav,
  onLogout,
  profileHref = "/dashboard/profile",
  contextBanner,
}: {
  business?: ApiBusiness;
  user?: ApiProfileUser & { avatar?: string };
  children: React.ReactNode;
  navigationItems?: DashboardNavItem[];
  secondaryNavigationItems?: DashboardNavItem[];
  onLogout?: () => Promise<void> | void;
  profileHref?: string | null;
  contextBanner?: React.ReactNode;
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("DashboardLayout");
  const isRtl = locale === "ar";
  const handleLogout = async () => {
    if (onLogout) {
      await onLogout();
      return;
    }
    const result = await logout();
    if ("error" in result) return;
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <motion.div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
        fixed top-0 bottom-0 start-0 w-64 bg-sidebar border-e border-sidebar-border z-50
        transform transition-transform duration-200 ease-out
        ${sidebarOpen ? "translate-x-0" : isRtl ? "translate-x-full" : "-translate-x-full"}
        lg:!translate-x-0
      `}
      >
        {/* Background gradient effect */}
        <div className="absolute top-0 start-0 w-full h-32 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />

        <div className="flex flex-col h-full relative">
          {/* Logo */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-sidebar-border">
            <Link href="/" className="flex items-center gap-2.5">
              <Logo size={32} />
              <span className="leading-tight">
                <span className="block font-medium text-sidebar-foreground">
                  Lucien <span className="gradient-text font-normal">AI</span>
                </span>
                <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {t("brand.poweredBy")}
                </span>
              </span>
            </Link>
            <button
              className="lg:hidden text-sidebar-foreground"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={20} />
            </button>
          </div>

          {/* Business selector */}
          <div className="px-4 py-4 border-b border-sidebar-border">
            <button className="w-full flex items-center justify-between px-3 py-2 rounded-md bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-sidebar-foreground text-sm hover:border-primary/40 transition-colors">
              <span className="truncate">
                {business?.name || t("business.fallbackName")}
              </span>
              <ChevronDown size={16} />
            </button>
          </div>

          {/* Main navigation */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto message-scrollbar">
            {navigationItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all
                  ${
                    isActiveRoute(pathname, item.href, DASHBOARD_EXACT_ROUTES)
                      ? "bg-gradient-to-r from-primary/15 to-accent/10 text-sidebar-foreground border-s-2 border-primary"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  }
                `}
              >
                <item.icon size={18} strokeWidth={1.5} />
                {item.label ?? t(`navigation.${item.key}`)}
              </Link>
            ))}
          </nav>

          {/* Secondary navigation */}
          <div className="px-4 py-4 border-t border-sidebar-border space-y-1">
            {secondaryNavigationItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all
                  ${
                    isActiveRoute(pathname, item.href, DASHBOARD_EXACT_ROUTES)
                      ? "bg-gradient-to-r from-primary/15 to-accent/10 text-sidebar-foreground border-s-2 border-primary"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  }
                `}
              >
                <item.icon size={18} strokeWidth={1.5} />
                {item.label ?? t(`secondaryNavigation.${item.key}`)}
              </Link>
            ))}
          </div>

          {/* User section */}
          <div className="px-4 py-4 border-t border-sidebar-border relative">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-destructive/20 to-primary/20 flex items-center justify-center text-sm text-foreground">
                <Shield className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {user?.email}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="text-muted-foreground hover:text-sidebar-foreground transition-colors"
                aria-label="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-w-0 overflow-x-hidden lg:ps-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 min-w-0 items-center justify-between overflow-hidden border-b border-border bg-background/80 px-6 backdrop-blur-sm">
          <button
            className="lg:hidden text-foreground"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={20} />
          </button>

          <div className="hidden min-w-0 max-w-[min(560px,45vw)] items-center gap-2 rounded-full border border-primary/20 bg-gradient-to-r from-primary/10 to-accent/10 px-3 py-1.5 text-sm sm:flex">
            <span className="h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-primary to-accent animate-pulse" />
            <span className="truncate bg-gradient-to-r from-primary to-accent bg-clip-text font-medium text-transparent">
              {t("status.aiMobileNumber", {
                number: business?.twilio?.mobileNumber || "",
              })}
            </span>
          </div>

          <div className="ms-auto flex min-w-0 shrink-0 items-center gap-2 sm:gap-4">
            {/* Notification Center */}
            <NotificationCenter />

            {/* Lucien status */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-sm">
              <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent animate-pulse" />
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent font-medium">
                {t("status.lucienActive")}
              </span>
            </div>

            <LanguageSwitcher className="hidden sm:flex" />

            <ThemeToggle />

            {/* Profile Avatar */}
            {profileHref ? (
              <Link
                href={profileHref}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-sm font-medium text-foreground hover:from-primary/30 hover:to-accent/30 transition-colors border border-border hover:border-primary/30"
              >
                <Avatar className="h-9 w-9 cursor-pointer">
                  <AvatarImage src={user?.avatar || ""} />
                  <AvatarFallback>
                    {user?.name?.charAt(0)?.toUpperCase() ||
                      t("profile.fallbackInitial")}
                  </AvatarFallback>
                </Avatar>
              </Link>
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-sm font-medium text-foreground border border-border">
                <Avatar className="h-9 w-9 cursor-pointer">
                  <AvatarImage src={user?.avatar || ""} />
                  <AvatarFallback>
                    {user?.name?.charAt(0)?.toUpperCase() ||
                      t("profile.fallbackInitial")}
                  </AvatarFallback>
                </Avatar>
              </div>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="min-w-0 overflow-x-hidden p-6">
          <motion.div
            className="min-w-0 max-w-full overflow-x-hidden"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
          >
            {contextBanner}
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
