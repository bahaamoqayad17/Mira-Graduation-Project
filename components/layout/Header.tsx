"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import type { ApiProfile, ApiProfileUser } from "@/types/auth";
import { useTranslations } from "next-intl";
import {
  getDefaultAccessRoute,
  hasOwnerAccess,
  hasProviderAccess,
  isSuperAdminAccess,
} from "@/lib/auth/access";
import { isActiveRoute } from "@/lib/routing/is-active-route";
import { PUBLIC_ROUTES } from "@/lib/routing/routes";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { logout } from "@/actions/auth-actions";

type HeaderData =
  | (ApiProfile & { user: ApiProfileUser & { avatar?: string } })
  | null
  | undefined;

const Header = ({ data }: { data?: HeaderData }) => {
  const t = useTranslations("Header");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const access = data?.access;
  const dashboardHref = getDefaultAccessRoute(access);
  const profileHref = isSuperAdminAccess(access)
    ? "/admin/settings"
    : hasOwnerAccess(access)
      ? "/dashboard/profile"
      : hasProviderAccess(access)
        ? "/provider/profile"
        : "/dashboard/profile";
  const navLinks = [
    { href: PUBLIC_ROUTES.home, label: t("navigation.home") },
    { href: PUBLIC_ROUTES.exploreMira, label: t("navigation.exploreMira") },
    { href: PUBLIC_ROUTES.pricing, label: t("navigation.pricing") },
    { href: PUBLIC_ROUTES.faq, label: t("navigation.faq") },
    { href: PUBLIC_ROUTES.contact, label: t("navigation.contact") },
  ];
  const exactOnlyRoutes = navLinks.map((link) => link.href);

  const handleLogout = async () => {
    try {
      const result = await logout();
      if ("error" in result) return;
      router.push("/");
      router.refresh();
    } catch {}
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/30">
      <div className="container mx-auto px-6">
        <nav className="flex items-center justify-between h-16">
          {/* Logo - The Dot as primary element */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="transition-transform duration-300 group-hover:scale-105">
              <Logo size={32} className="w-8 h-8" />
            </div>
            <span className="font-semibold text-foreground tracking-[0.18em]">
              MIRA
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors duration-300 relative ${
                  isActiveRoute(pathname, link.href, exactOnlyRoutes)
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
                {isActiveRoute(pathname, link.href, exactOnlyRoutes) && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-primary/60 rounded-full" />
                )}
              </Link>
            ))}
          </div>

          {data?.user ? (
            <div className="hidden md:flex items-center gap-3">
              <LanguageSwitcher />
              <ThemeToggle />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="focus:outline-none">
                    <Avatar className="h-9 w-9 cursor-pointer">
                      <AvatarImage src={data.user.avatar || ""} />
                      <AvatarFallback>
                        {data.user.name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">
                        {data.user.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {data.user.email}
                      </span>
                    </div>
                  </DropdownMenuLabel>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem asChild>
                    <Link href={dashboardHref}>{t("actions.dashboard")}</Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild>
                    <Link href={profileHref}>
                      {t("actions.profile")}
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-red-500 focus:text-red-500"
                  >
                    {t("actions.logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <LanguageSwitcher />
              <ThemeToggle />

              <Link href="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-foreground"
                >
                  {t("actions.signIn")}
                </Button>
              </Link>

              <Button
                size="sm"
                className="btn-gradient"
                onClick={() => router.push("/setup-mira")}
              >
                {t("actions.requestAccess")}
              </Button>
            </div>
          )}

          {/* Mobile Actions */}
          <div className="flex items-center gap-2 md:hidden">
            <LanguageSwitcher />
            <ThemeToggle />
            <button
              className="p-2 text-foreground"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={t("actions.toggleMenu")}
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden py-6 border-t border-border/30 animate-fade-in">
            <div className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm py-2 transition-colors duration-300 ${
                    isActiveRoute(pathname, link.href, exactOnlyRoutes)
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <div className="flex flex-col gap-3 pt-4 border-t border-border/30">
                {data?.user ? (
                  <>
                    <Link href={dashboardHref} onClick={() => setIsMenuOpen(false)}>
                      <Button variant="ghost" className="w-full justify-center">
                        {t("actions.dashboard")}
                      </Button>
                    </Link>
                    <Link href={profileHref} onClick={() => setIsMenuOpen(false)}>
                      <Button variant="ghost" className="w-full justify-center">
                        {t("actions.profile")}
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      className="w-full justify-center text-red-500 hover:text-red-500"
                      onClick={async () => {
                        setIsMenuOpen(false);
                        await handleLogout();
                      }}
                    >
                      {t("actions.logout")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Link href="/login" onClick={() => setIsMenuOpen(false)}>
                      <Button variant="ghost" className="w-full justify-center">
                        {t("actions.signIn")}
                      </Button>
                    </Link>
                    <Button
                      className="w-full justify-center btn-gradient"
                      onClick={() => {
                        setIsMenuOpen(false);
                        router.push("/setup-mira");
                      }}
                    >
                      {t("actions.requestAccess")}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
