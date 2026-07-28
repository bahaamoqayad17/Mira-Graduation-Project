"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Hourglass,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import NotificationCenter from "@/components/dashboard/NotificationCenter";
import { logout, setActiveBusinessContext } from "@/actions/auth-actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ProviderShellData } from "@/types/provider";
import { providerBusinesses as mockProviderBusinesses } from "@/lib/provider/mock-data";
import {
  PROVIDER_MOCK_BUSINESS_COOKIE_NAME,
  getProviderMockBusinessCookieMaxAge,
} from "@/lib/provider/mock-business-context";
import type { LucideIcon } from "lucide-react";
import { isActiveRoute } from "@/lib/routing/is-active-route";
import { PROVIDER_EXACT_ROUTES } from "@/lib/routing/routes";

type ProviderNavItem = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
};

const defaultNavigation: ProviderNavItem[] = [
  {
    key: "overview",
    label: "My Day",
    href: "/provider",
    icon: LayoutDashboard,
  },
  {
    key: "schedule",
    label: "Schedule",
    href: "/provider/schedule",
    icon: CalendarDays,
  },
  {
    key: "waitlist",
    label: "Waitlist",
    href: "/provider/waitlist",
    icon: Hourglass,
  },
  { key: "guests", label: "Guests", href: "/provider/guests", icon: Users },
  // { key: "conversations", label: "Conversations", href: "/provider/conversations", icon: MessageSquare },
  // { key: "recovery", label: "Recovery", href: "/provider/recovery", icon: CalendarDays },
  {
    key: "earnings",
    label: "Earnings",
    href: "/provider/earnings",
    icon: CreditCard,
  },
  // { key: "performance", label: "Performance", href: "/provider/performance", icon: BadgeDollarSign },
  // { key: "development", label: "Development", href: "/provider/development", icon: Sparkles },
  // { key: "progression", label: "Progression", href: "/provider/progression", icon: Sparkles },
  {
    key: "services",
    label: "Services",
    href: "/provider/services",
    icon: Sparkles,
  },
  {
    key: "availability",
    label: "Availability",
    href: "/provider/availability",
    icon: CalendarDays,
  },
  {
    key: "notifications",
    label: "Notifications",
    href: "/provider/notifications",
    icon: Bell,
  },
  {
    key: "businesses",
    label: "Businesses",
    href: "/provider/businesses",
    icon: BriefcaseBusiness,
  },
];

const defaultSecondaryNavigation: ProviderNavItem[] = [
  {
    key: "profile",
    label: "Profile",
    href: "/provider/profile",
    icon: UserRound,
  },
  {
    key: "settings",
    label: "Settings",
    href: "/provider/settings",
    icon: Settings,
  },
  { key: "help", label: "Help", href: "/provider/help", icon: CircleHelp },
];

function writeBusinessCookie(businessId: string) {
  document.cookie = `${PROVIDER_MOCK_BUSINESS_COOKIE_NAME}=${businessId}; path=/; max-age=${getProviderMockBusinessCookieMaxAge()}; SameSite=Lax`;
}

function ProviderLayoutInner({
  children,
  initialData,
  navigationItems = defaultNavigation,
  secondaryNavigationItems = defaultSecondaryNavigation,
  onBusinessChange,
  onLogout,
  profileHref = "/provider/profile",
  contextBanner,
}: {
  children: React.ReactNode;
  initialData: ProviderShellData;
  navigationItems?: ProviderNavItem[];
  secondaryNavigationItems?: ProviderNavItem[];
  onBusinessChange?: (businessId: string) => Promise<void> | void;
  onLogout?: () => Promise<void> | void;
  profileHref?: string | null;
  contextBanner?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSwitchingBusiness, startSwitchingBusiness] = useTransition();
  const [selectedBusinessId, setSelectedBusinessId] = useState(
    initialData.selectedBusinessId,
  );
  useEffect(() => {
    setSelectedBusinessId(initialData.selectedBusinessId);
  }, [initialData.selectedBusinessId]);

  const selectedBusiness = useMemo(
    () =>
      initialData.businesses.find(
        (business) => business.id === selectedBusinessId,
      ) ?? initialData.selectedBusiness,
    [initialData.businesses, initialData.selectedBusiness, selectedBusinessId],
  );

  const handleBusinessChange = (businessId: string) => {
    setSelectedBusinessId(businessId);

    if (onBusinessChange) {
      startSwitchingBusiness(async () => {
        await onBusinessChange(businessId);
      });
      return;
    }

    const selectedIndex = initialData.businesses.findIndex(
      (business) => business.id === businessId,
    );
    const mockBusiness =
      mockProviderBusinesses[
        selectedIndex >= 0
          ? selectedIndex % mockProviderBusinesses.length
          : 0
      ];

    if (mockBusiness?.id) {
      writeBusinessCookie(mockBusiness.id);
    }

    startSwitchingBusiness(async () => {
      const result = await setActiveBusinessContext({
        businessId,
        role: "provider",
      });

      if ("error" in result) {
        setSelectedBusinessId(initialData.selectedBusinessId);
        return;
      }

      router.refresh();
    });
  };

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
    <div className="min-h-screen bg-background">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex h-screen w-72 flex-col overflow-hidden border-e border-sidebar-border bg-sidebar transition-transform duration-200 lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-6">
          <Link href="/" className="flex items-center gap-3">
            <Logo size={32} />
            <span className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-[0.26em] text-sidebar-foreground">
                MIRA
              </span>
              <span className="text-[11px] text-muted-foreground">
                Provider workspace
              </span>
            </span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="border-b border-sidebar-border px-4 py-4">
          <div
            className={cn(
              "rounded-lg border border-primary/20 bg-gradient-to-r px-4 py-4",
              selectedBusiness.accentClass,
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">
                  Active business
                </p>
                <p className="mt-2 text-base font-semibold text-sidebar-foreground">
                  {selectedBusiness.name}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {selectedBusiness.summaryLine}
                </p>
              </div>
              <Badge
                variant="outline"
                className="border-primary/30 bg-background/60"
              >
                {selectedBusiness.roleLabel}
              </Badge>
            </div>
          </div>
        </div>

        <nav className="message-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-4">
          {navigationItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md border-s-2 border-transparent px-3 py-2.5 text-sm transition-colors",
                isActiveRoute(pathname, item.href, PROVIDER_EXACT_ROUTES)
                  ? "border-primary bg-gradient-to-r from-primary/15 to-accent/10 text-sidebar-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="border-t border-sidebar-border px-4 py-4">
          {secondaryNavigationItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "mb-1 flex items-center gap-3 rounded-md border-s-2 border-transparent px-3 py-2.5 text-sm transition-colors last:mb-0",
                isActiveRoute(pathname, item.href, PROVIDER_EXACT_ROUTES)
                  ? "border-primary bg-gradient-to-r from-primary/15 to-accent/10 text-sidebar-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </div>

        <div className="border-t border-sidebar-border px-4 py-4">
          <div className="flex items-center gap-3 rounded-lg border border-sidebar-border bg-background/40 px-3 py-3">
            <Avatar className="h-10 w-10 border border-border">
              <AvatarFallback>{initialData.profile.initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-sidebar-foreground">
                {initialData.profile.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {initialData.profile.email}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="lg:ps-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="hidden sm:block">
              <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">
                Provider mode
              </p>
              <p className="text-sm font-medium text-foreground">
                {selectedBusiness.headline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Select
              value={selectedBusinessId}
              onValueChange={handleBusinessChange}
              disabled={isSwitchingBusiness}
            >
              <SelectTrigger className="h-9 w-[210px] border-primary/20 bg-background/80 text-start">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {initialData.businesses.map((business) => (
                  <SelectItem key={business.id} value={business.id}>
                    {business.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <NotificationCenter />
            <LanguageSwitcher className="hidden sm:flex" />
            <ThemeToggle />
            {profileHref ? (
              <Link href={profileHref}>
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarFallback>{initialData.profile.initials}</AvatarFallback>
                </Avatar>
              </Link>
            ) : (
              <Avatar className="h-9 w-9 border border-border">
                <AvatarFallback>{initialData.profile.initials}</AvatarFallback>
              </Avatar>
            )}
          </div>
        </header>

        <main className="min-h-[calc(100vh-4rem)] px-4 py-6 sm:px-6">
          {contextBanner}
          {children}
        </main>
      </div>
    </div>
  );
}

export default function ProviderLayout({
  children,
  initialData,
  navigationItems,
  secondaryNavigationItems,
  onBusinessChange,
  onLogout,
  profileHref,
  contextBanner,
}: {
  children: React.ReactNode;
  initialData: ProviderShellData;
  navigationItems?: ProviderNavItem[];
  secondaryNavigationItems?: ProviderNavItem[];
  onBusinessChange?: (businessId: string) => Promise<void> | void;
  onLogout?: () => Promise<void> | void;
  profileHref?: string | null;
  contextBanner?: React.ReactNode;
}) {
  return (
    <ProviderLayoutInner
      initialData={initialData}
      navigationItems={navigationItems}
      secondaryNavigationItems={secondaryNavigationItems}
      onBusinessChange={onBusinessChange}
      onLogout={onLogout}
      profileHref={profileHref}
      contextBanner={contextBanner}
    >
      {children}
    </ProviderLayoutInner>
  );
}
