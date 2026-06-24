"use client";

import { motion } from "framer-motion";
import { ArrowLeft, CalendarCheck, MessageSquare, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type {
  AdminGuestDetail as GuestDetail,
  AdminGuestTimelineItem as GuestTimelineItem,
} from "@/types/admin";
import { useTranslations } from "next-intl";

interface AdminGuestDetailClientProps {
  guest: GuestDetail;
  timeline: GuestTimelineItem[];
}

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

export default function AdminGuestDetailClient({
  guest,
  timeline,
}: AdminGuestDetailClientProps) {
  const t = useTranslations("AdminGuestDetail");

  const metrics = [
    { label: t("metrics.bookings"), value: guest.bookings, icon: CalendarCheck },
    { label: t("metrics.spend"), value: guest.spend, icon: Wallet },
    { label: t("metrics.conversations"), value: guest.conversations, icon: MessageSquare },
  ];

  return (
    <motion.div className="space-y-6" initial="initial" animate="animate">
      <motion.div variants={fadeInUp}>
        <Link
          href="/admin/guests"
          className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("back")}
        </Link>
        <h1 className="text-2xl font-medium">{guest.name}</h1>
        <p className="mt-1 text-muted-foreground">
          {guest.phone} - {guest.email}
        </p>
      </motion.div>

      <motion.div className="grid gap-4 sm:grid-cols-3" variants={fadeInUp}>
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label}>
              <CardContent className="p-4">
                <Icon className="mb-3 h-4 w-4 text-primary" />
                <p className="text-2xl font-semibold">{metric.value}</p>
                <p className="text-xs text-muted-foreground">{metric.label}</p>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("profile.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground">{t("profile.sentiment")}</p>
              <Badge className="mt-1 bg-success/10 text-success">
                {t(`sentiment.${guest.sentiment}`)}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("profile.businesses")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {guest.businesses.map((business) => (
                  <Badge key={business} variant="outline">
                    {business}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("profile.memory")}</p>
              <ul className="mt-2 space-y-2 text-sm">
                {guest.preferences.map((preference) => (
                  <li key={preference}>{preference}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("timeline.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {timeline.map((item) => (
              <div
                key={`${item.title}-${item.meta}`}
                className="rounded-lg border border-border p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                  <Badge variant="outline">{item.type}</Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{item.meta}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
