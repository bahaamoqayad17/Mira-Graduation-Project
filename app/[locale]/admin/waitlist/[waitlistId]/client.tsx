"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type {
  AdminWaitlistDetail as WaitlistDetail,
  AdminWaitlistOpportunity as WaitlistOpportunity,
} from "@/types/admin";
import { useTranslations } from "next-intl";

interface AdminWaitlistDetailClientProps {
  entry: WaitlistDetail;
  opportunities: WaitlistOpportunity[];
}

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

export default function AdminWaitlistDetailClient({
  entry,
  opportunities,
}: AdminWaitlistDetailClientProps) {
  const t = useTranslations("AdminWaitlistDetail");

  return (
    <motion.div className="space-y-6" initial="initial" animate="animate">
      <motion.div
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        variants={fadeInUp}
      >
        <div>
          <Link
            href="/admin/waitlist"
            className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("back")}
          </Link>
          <h1 className="text-2xl font-medium">{entry.guest}</h1>
          <p className="mt-1 text-muted-foreground">
            {entry.business} - {entry.service}
          </p>
        </div>
        <Button>{t("actions.convert")}</Button>
      </motion.div>

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("details.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{t("details.status")}</span>
              <Badge className="bg-success/10 text-success">
                {t(`status.${entry.status}`)}
              </Badge>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{t("details.time")}</span>
              <span>{entry.preferredTime}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{t("details.value")}</span>
              <span>{entry.value}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{t("details.created")}</span>
              <span>{entry.createdAt}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("opportunities.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {opportunities.map((opportunity) => (
              <div
                key={`${opportunity.provider}-${opportunity.time}`}
                className="rounded-lg border border-border p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{opportunity.provider}</p>
                    <p className="text-sm text-muted-foreground">
                      {opportunity.time}
                    </p>
                  </div>
                  <Badge className="bg-primary/10 text-primary">
                    <Sparkles className="mr-1 h-3 w-3" />
                    {opportunity.confidence}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {opportunity.reason}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
