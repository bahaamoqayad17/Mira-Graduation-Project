"use client";

import { motion } from "framer-motion";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MessageSquare,
  Ticket,
  UserRound,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type { AdminBookingDetail, BookingTimelineItem } from "@/types/admin";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

interface AdminBookingDetailClientProps {
  booking: AdminBookingDetail;
}

const statusClasses = {
  confirmed: "bg-primary/10 text-primary",
  completed: "bg-success/10 text-success",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  no_show: "bg-warning/10 text-warning",
};

const sourceClasses = {
  mira: "bg-accent/10 text-accent",
  dashboard: "bg-primary/10 text-primary",
  manual: "bg-muted text-muted-foreground",
  walk_in: "bg-success/10 text-success",
};

export default function AdminBookingDetailClient({
  booking,
}: AdminBookingDetailClientProps) {
  const t = useTranslations("AdminBookingDetail");

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={{ animate: { transition: { staggerChildren: 0.05 } } }}
    >
      <motion.div variants={fadeInUp}>
        <Button asChild variant="ghost" className="-ml-3 mb-2">
          <Link href="/admin/bookings">{t("actions.back")}</Link>
        </Button>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-foreground">
                {booking.id}
              </h1>
              <Badge className={statusClasses[booking.status]}>
                {t(`status.${booking.status}`)}
              </Badge>
              <Badge className={sourceClasses[booking.source]}>
                {t(`source.${booking.source}`)}
              </Badge>
            </div>
            <p className="mt-1 text-muted-foreground">
              {booking.service} - {booking.customer} - {booking.dateTime}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline">{t("actions.cancel")}</Button>
            <Button>{t("actions.reschedule")}</Button>
          </div>
        </div>
      </motion.div>

      <motion.div className="grid gap-4 md:grid-cols-4" variants={fadeInUp}>
        <InfoCard icon={Building2} label={t("fields.business")} value={booking.business} />
        <InfoCard icon={UserRound} label={t("fields.customer")} value={booking.customer} />
        <InfoCard icon={Users} label={t("fields.provider")} value={booking.provider} />
        <InfoCard icon={CreditCard} label={t("fields.amount")} value={`${booking.amount} - ${booking.paymentStatus}`} />
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <motion.div variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                {t("timeline.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {booking.timeline.map((item) => (
                <div key={item.id} className="flex gap-4">
                  <div className="mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1 rounded-lg border border-border bg-background/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium text-foreground">{item.title}</p>
                      <Badge variant="outline">{t(`timeline.source.${item.source}`)}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {item.time}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        <motion.aside className="space-y-4" variants={fadeInUp}>
          <SideCard
            icon={Calendar}
            title={t("details.appointment")}
            lines={[booking.dateTime, booking.service, booking.provider]}
          />
          <SideCard
            icon={MessageSquare}
            title={t("details.conversation")}
            lines={[booking.relatedConversation]}
            href={`/admin/conversations/${booking.relatedConversation}`}
          />
          <SideCard
            icon={Ticket}
            title={t("details.support")}
            lines={[booking.relatedTicket]}
            href={`/admin/support/${booking.relatedTicket}`}
          />
          <SideCard
            icon={CreditCard}
            title={t("details.payment")}
            lines={[booking.amount, booking.paymentStatus]}
            href="/admin/billing"
          />
        </motion.aside>
      </div>
    </motion.div>
  );
}

function InfoCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Icon className="h-4 w-4" />
          {label}
        </div>
        <p className="font-medium text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}

function SideCard({
  icon: Icon,
  title,
  lines,
  href,
}: {
  icon: LucideIcon;
  title: string;
  lines: string[];
  href?: string;
}) {
  const content = (
    <Card className={href ? "transition-colors hover:border-primary/40" : ""}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {lines.map((line) => (
          <p key={line} className="break-words text-sm text-muted-foreground">
            {line}
          </p>
        ))}
      </CardContent>
    </Card>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
