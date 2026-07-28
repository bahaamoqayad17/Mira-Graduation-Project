"use client";

import { motion } from "framer-motion";
import {
  CreditCard,
  Activity,
  Bot,
  Brain,
  Building2,
  Calendar,
  ClipboardClock,
  ClipboardList,
  DollarSign,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Search as SearchIcon,
  Send,
  Settings,
  Shield,
  Sparkles,
  Ticket,
  UserRound,
  Users,
  TestTube2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import Logo from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTranslations } from "next-intl";
import NotificationCenter from "@/components/dashboard/NotificationCenter";
import { logout } from "@/actions/auth-actions";
import type { ApiProfile } from "@/types/auth";
import { isActiveRoute } from "@/lib/routing/is-active-route";
import { ADMIN_EXACT_ROUTES, APP_ROUTES } from "@/lib/routing/routes";

type AdminNavigationItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  planned?: boolean;
};

type AdminNavigationSection = {
  label: string;
  items: AdminNavigationItem[];
};

export default function AdminLayout({
  children,
  profile,
}: {
  children: React.ReactNode;
  profile?: ApiProfile | null;
}) {
  const t = useTranslations("AdminLayout");
  const pathname = usePathname();
  const router = useRouter();
  const user = profile?.user;
  const userName = user?.name?.trim() || t("user.name");
  const userEmail = user?.email?.trim() || t("user.role");
  const userInitial = userName.charAt(0).toUpperCase() || "A";

  const navigationSections: AdminNavigationSection[] = [
    {
      label: t("sections.platform"),
      items: [
        { name: t("navigation.overview"), href: APP_ROUTES.admin, icon: LayoutDashboard },
        { name: t("navigation.globalSearch"), href: "/admin/search", icon: SearchIcon },
      ],
    },
    {
      label: t("sections.operations"),
      items: [
        { name: t("navigation.businesses"), href: "/admin/businesses", icon: Building2 },
        { name: t("navigation.providers"), href: "/admin/providers", icon: Users },
        { name: t("navigation.guests"), href: "/admin/guests", icon: UserRound },
        { name: t("navigation.conversations"), href: "/admin/conversations", icon: MessageSquare },
        { name: t("navigation.bookings"), href: "/admin/bookings", icon: Calendar },
        { name: t("navigation.waitlist"), href: "/admin/waitlist", icon: ClipboardClock },
      ],
    },
    {
      label: t("sections.mira"),
      items: [
        { name: t("navigation.miraOps"), href: "/admin/mira", icon: Bot },
        { name: t("navigation.miraCentral"), href: "/admin/mira-central", icon: TestTube2 },
        { name: t("navigation.intelligenceCenter"), href: "/admin/intelligence", icon: Brain },
        { name: t("navigation.messaging"), href: "/admin/messaging", icon: Send },
      ],
    },
    {
      label: t("sections.business"),
      items: [
        { name: t("navigation.revenue"), href: "/admin/revenue", icon: DollarSign },
        { name: t("navigation.billing"), href: "/admin/billing", icon: CreditCard },
        { name: t("navigation.support"), href: "/admin/support", icon: Ticket },
        { name: t("navigation.feedback"), href: "/admin/feedback", icon: HeartHandshake },
      ],
    },
    {
      label: t("sections.system"),
      items: [
        { name: t("navigation.systemHealth"), href: "/admin/health", icon: Activity },
        { name: t("navigation.auditLogs"), href: "/admin/logs", icon: ClipboardList },
        { name: t("navigation.settings"), href: "/admin/settings", icon: Settings },
      ],
    },
  ];

  const handleLogout = async () => {
    const result = await logout();
    if ("error" in result) return;
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col relative">
        {/* Background gradient effect */}
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-destructive/5 to-transparent pointer-events-none" />

        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border relative">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo size={32} />
            <div className="flex items-center gap-2">
              <span className="leading-tight">
                <span className="block font-medium text-sidebar-foreground">
                  Lucien <span className="gradient-text font-normal">AI</span>
                </span>
                <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {t("brand.poweredBy")}
                </span>
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-gradient-to-r from-destructive/20 to-destructive/10 text-destructive border border-destructive/20">
                {t("brand.admin")}
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-5 space-y-5 overflow-y-auto relative">
          {navigationSections.map((section) => (
            <div key={section.label} className="space-y-1.5">
              <p className="px-3 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {section.label}
              </p>
              {section.items.map((item) => {
                const content = (
                  <>
                    <item.icon size={18} strokeWidth={1.5} />
                    <span className="flex-1 truncate">{item.name}</span>
                    {item.planned && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {t("navigation.planned")}
                      </span>
                    )}
                  </>
                );

                if (item.planned) {
                  return (
                    <div
                      key={item.name}
                      className="flex cursor-not-allowed items-center gap-3 rounded-md px-3 py-2.5 text-sm text-sidebar-foreground/35"
                    >
                      {content}
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`
                      flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all
                      ${
                        isActiveRoute(pathname, item.href, ADMIN_EXACT_ROUTES)
                          ? "bg-gradient-to-r from-destructive/15 to-primary/10 text-sidebar-foreground border-l-2 border-destructive"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                      }
                    `}
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User section */}
        <div className="px-4 py-4 border-t border-sidebar-border relative">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-destructive/20 to-primary/20 flex items-center justify-center text-sm font-medium text-foreground">
              {user ? userInitial : <Shield className="w-4 h-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {userName}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {userEmail}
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
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        {/* Top bar */}
        <header className="h-16 border-b border-border bg-background/80 backdrop-blur-sm flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <Link href="/admin/search" className="relative block w-72">
              <SearchIcon className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                readOnly
                placeholder={t("topbar.search")}
                className="h-9 cursor-pointer border-0 bg-secondary/50 pl-9"
              />
            </Link>
          </div>

          <div className="flex items-center gap-4">
            {/* Alerts */}
            <NotificationCenter />

            {/* Environment */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-sm">
              <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent" />
              <span className="text-foreground font-medium">
                {t("topbar.environment")}
              </span>
            </div>

            <ThemeToggle />

            {/* Profile Avatar */}
            <Link
              href="/admin/settings"
              className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-sm font-medium text-foreground hover:from-primary/30 hover:to-accent/30 transition-colors border border-border hover:border-primary/30"
            >
              <Sparkles className="h-4 w-4" />
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 overflow-auto">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
