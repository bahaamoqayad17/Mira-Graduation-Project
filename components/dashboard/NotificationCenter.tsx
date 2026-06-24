"use client";

import { useState, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Bell,
  X,
  Calendar,
  Star,
  AlertTriangle,
  Clock,
  DollarSign,
  Settings,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";

export interface Notification {
  id: string;
  type: "booking" | "review" | "payment" | "alert" | "system";
  title: string;
  message: string;
  time: string;
  read: boolean;
  actionUrl?: string;
  priority?: "low" | "medium" | "high";
  metadata?: {
    customerName?: string;
    amount?: number;
    rating?: number;
  };
}

const createMockNotifications = (
  t: ReturnType<typeof useTranslations>,
): Notification[] => [
  {
    id: "1",
    type: "booking",
    title: t("mock.newBooking.title"),
    message: t("mock.newBooking.message"),
    time: t("time.minutesAgo", { count: 2 }),
    read: false,
    priority: "medium",
    metadata: { customerName: "Marcus Johnson" },
  },
  {
    id: "2",
    type: "review",
    title: t("mock.newReview.title"),
    message: t("mock.newReview.message"),
    time: t("time.minutesAgo", { count: 15 }),
    read: false,
    priority: "low",
    metadata: { customerName: "Sarah Lee", rating: 5 },
  },
  {
    id: "3",
    type: "alert",
    title: t("mock.lowRating.title"),
    message: t("mock.lowRating.message"),
    time: t("time.hoursAgo", { count: 1 }),
    read: false,
    priority: "high",
    metadata: { customerName: "David Kim", rating: 2 },
  },
  {
    id: "4",
    type: "payment",
    title: t("mock.paymentReceived.title"),
    message: t("mock.paymentReceived.message", { amount: "$75.00" }),
    time: t("time.hoursAgo", { count: 2 }),
    read: true,
    priority: "low",
    metadata: { customerName: "Emily Chen", amount: 75 },
  },
  {
    id: "5",
    type: "booking",
    title: t("mock.bookingCancelled.title"),
    message: t("mock.bookingCancelled.message"),
    time: t("time.hoursAgo", { count: 3 }),
    read: true,
    priority: "medium",
    metadata: { customerName: "Alex Rivera" },
  },
  {
    id: "6",
    type: "system",
    title: t("mock.weeklyReport.title"),
    message: t("mock.weeklyReport.message"),
    time: t("time.hoursAgo", { count: 5 }),
    read: true,
    priority: "low",
  },
  {
    id: "7",
    type: "booking",
    title: t("mock.busyDay.title"),
    message: t("mock.busyDay.message"),
    time: t("time.hoursAgo", { count: 6 }),
    read: true,
    priority: "medium",
  },
  {
    id: "8",
    type: "alert",
    title: t("mock.aiHandoff.title"),
    message: t("mock.aiHandoff.message"),
    time: t("time.hoursAgo", { count: 8 }),
    read: true,
    priority: "high",
  },
];

const typeIcons = {
  booking: Calendar,
  review: Star,
  payment: DollarSign,
  alert: AlertTriangle,
  system: Settings,
};

const typeColors = {
  booking: "bg-primary/10 text-primary",
  review: "bg-warning/10 text-warning",
  payment: "bg-success/10 text-success",
  alert: "bg-destructive/10 text-destructive",
  system: "bg-muted text-muted-foreground",
};

const priorityColors = {
  low: "border-l-muted-foreground",
  medium: "border-l-warning",
  high: "border-l-destructive",
};

interface NotificationCenterProps {
  onNotificationClick?: (notification: Notification) => void;
}

export default function NotificationCenter({
  onNotificationClick,
}: NotificationCenterProps) {
  const t = useTranslations("NotificationCenter");
  const locale = useLocale();
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  const [notifications, setNotifications] =
    useState<Notification[]>(() => createMockNotifications(t));
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === "all") return true;
    if (activeTab === "unread") return !n.read;
    return n.type === activeTab;
  });

  const markAsRead = (id: string) => {
    setNotifications(
      notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications(notifications.filter((n) => n.id !== id));
  };

  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification.id);
    onNotificationClick?.(notification);
  };

  // Simulate real-time notification
  useEffect(() => {
    const interval = setInterval(() => {
      // In production, this would be replaced with real-time updates
      // from Supabase or WebSocket
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center font-medium">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg">{t("title")}</SheetTitle>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs"
              >
                <Check size={14} className="mr-1" />
                {t("actions.markAllRead")}
              </Button>
            )}
          </div>
        </SheetHeader>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex flex-col"
        >
          <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent px-4 py-0 h-auto">
            <TabsTrigger
              value="all"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3"
            >
              {t("tabs.all")}
            </TabsTrigger>
            <TabsTrigger
              value="unread"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3"
            >
              {t("tabs.unread")}
              {unreadCount > 0 && (
                <Badge variant="secondary" className="ml-1.5 h-5 px-1.5">
                  {unreadCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="booking"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3"
            >
              {t("tabs.bookings")}
            </TabsTrigger>
            <TabsTrigger
              value="alert"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3"
            >
              {t("tabs.alerts")}
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1">
            <TabsContent value={activeTab} className="mt-0 p-0">
              {filteredNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <Bell className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="font-medium text-foreground mb-1">
                    {t("empty.title")}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {t("empty.description")}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredNotifications.map((notification) => {
                    const Icon = typeIcons[notification.type];
                    return (
                      <div
                        key={notification.id}
                        className={`p-4 hover:bg-secondary/30 transition-colors cursor-pointer border-l-4 ${
                          priorityColors[notification.priority || "low"]
                        } ${!notification.read ? "bg-secondary/20" : ""}`}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex gap-3">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              typeColors[notification.type]
                            }`}
                          >
                            <Icon size={18} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <h4
                                  className={`text-sm ${
                                    !notification.read ? "font-medium" : ""
                                  } text-foreground`}
                                >
                                  {notification.title}
                                </h4>
                                {!notification.read && (
                                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                                )}
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteNotification(notification.id);
                                }}
                                className="p-1 text-muted-foreground hover:text-foreground transition-colors shrink-0"
                              >
                                <X size={14} />
                              </button>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {notification.message}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <Clock
                                size={12}
                                className="text-muted-foreground"
                              />
                              <span className="text-xs text-muted-foreground">
                                {notification.time}
                              </span>
                              {notification.metadata?.rating && (
                                <div className="flex items-center gap-0.5 ml-2">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      size={10}
                                      className={
                                        i < notification.metadata!.rating!
                                          ? "text-warning fill-warning"
                                          : "text-muted-foreground"
                                      }
                                    />
                                  ))}
                                </div>
                              )}
                              {notification.metadata?.amount && (
                                <Badge
                                  variant="secondary"
                                  className="ml-2 text-xs"
                                >
                                  {formatCurrency(notification.metadata.amount)}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>

        {/* Settings */}
        <div className="border-t border-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm text-foreground">
                {t("settings.sound")}
              </span>
            </div>
            <Switch checked={soundEnabled} onCheckedChange={setSoundEnabled} />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm text-foreground">
                {t("settings.push")}
              </span>
            </div>
            <Switch checked={pushEnabled} onCheckedChange={setPushEnabled} />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
