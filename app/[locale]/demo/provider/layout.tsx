"use client";

import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  CreditCard,
  Hourglass,
  LayoutDashboard,
  Sparkles,
  Users,
} from "lucide-react";
import ProviderLayout from "@/components/layout/ProviderLayout";
import DemoLayoutContent from "@/components/demo/shared/DemoLayoutContent";
import DemoModeBanner from "@/components/demo/shared/DemoModeBanner";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoProviderShellData } from "@/lib/demo/live-adapters";
import { demoProviderWorld } from "@/lib/demo/provider/seed";

const navigationItems = [
  { key: "overview", label: "My Day", href: "/demo/provider", icon: LayoutDashboard },
  { key: "schedule", label: "Schedule", href: "/demo/provider/schedule", icon: CalendarDays },
  { key: "waitlist", label: "Waitlist", href: "/demo/provider/waitlist", icon: Hourglass },
  { key: "guests", label: "Guests", href: "/demo/provider/guests", icon: Users },
  { key: "earnings", label: "Earnings", href: "/demo/provider/earnings", icon: CreditCard },
  { key: "services", label: "Services", href: "/demo/provider/services", icon: Sparkles },
  { key: "availability", label: "Availability", href: "/demo/provider/availability", icon: CalendarDays },
  { key: "notifications", label: "Notifications", href: "/demo/provider/notifications", icon: Bell },
  { key: "businesses", label: "Businesses", href: "/demo/provider/businesses", icon: BriefcaseBusiness },
];

export default function DemoProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, updateSession } = useDemoStore();
  const initialData = getDemoProviderShellData(session?.provider ?? demoProviderWorld);

  return (
    <ProviderLayout
      initialData={initialData}
      navigationItems={navigationItems}
      secondaryNavigationItems={[]}
      profileHref={null}
      contextBanner={
        <DemoModeBanner description="This provider workspace uses local sample data. Schedule actions and updates stay inside the demo session." />
      }
      onBusinessChange={(businessId) => {
        updateSession((current) => ({
          ...current,
          provider: {
            ...current.provider,
            activeBusinessId: businessId,
          },
        }));
      }}
    >
      <DemoLayoutContent>{children}</DemoLayoutContent>
    </ProviderLayout>
  );
}
