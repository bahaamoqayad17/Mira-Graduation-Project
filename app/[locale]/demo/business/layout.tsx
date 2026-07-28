"use client";

import {
  Calendar,
  Clock,
  CreditCard,
  LifeBuoy,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Sparkles,
  Star,
  Users,
  Scissors,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import DemoLayoutContent from "@/components/demo/shared/DemoLayoutContent";
import DemoModeBanner from "@/components/demo/shared/DemoModeBanner";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoDashboardBusiness, getDemoDashboardUser } from "@/lib/demo/live-adapters";
import { demoBusinessWorld } from "@/lib/demo/business/seed";

const navigationItems = [
  { key: "overview", href: "/demo/business", icon: LayoutDashboard },
  { key: "conversations", href: "/demo/business/conversations", icon: MessageSquare },
  { key: "bookings", href: "/demo/business/bookings", icon: Calendar },
  { key: "waitlist", href: "/demo/business/waitlist", icon: Clock },
  { key: "customers", href: "/demo/business/customers", icon: Users },
  { key: "team", href: "/demo/business/team", icon: Users, label: "Team" },
  { key: "services", href: "/demo/business/services", icon: Scissors, label: "Services" },
  { key: "payments", href: "/demo/business/payments", icon: CreditCard, label: "Payments" },
];

const secondaryNavigationItems = [
  { key: "exploreMira", href: "/demo/business/explore-mira", icon: Sparkles, label: "Explore MIRA" },
  { key: "myAvailability", href: "/demo/business/availability", icon: Clock, label: "Availability" },
  { key: "feedback", href: "/demo/business/feedback", icon: Star, label: "Feedback" },
  { key: "supportTickets", href: "/demo/business/support-tickets", icon: LifeBuoy, label: "Support tickets" },
  { key: "settings", href: "/demo/business/settings", icon: Settings, label: "Settings" },
];

export default function DemoBusinessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session } = useDemoStore();
  const business = getDemoDashboardBusiness(session?.business ?? demoBusinessWorld);
  const user = getDemoDashboardUser();

  return (
    <DashboardLayout
      business={business}
      user={user}
      navigationItems={navigationItems}
      secondaryNavigationItems={secondaryNavigationItems}
      profileHref={null}
      contextBanner={
        <DemoModeBanner description="This business dashboard runs on local sample data. Any changes stay inside the demo session until you reset it." />
      }
    >
      <DemoLayoutContent>{children}</DemoLayoutContent>
    </DashboardLayout>
  );
}
