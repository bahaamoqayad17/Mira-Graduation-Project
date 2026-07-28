"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Loader2, MessageSquareText, QrCode, Store } from "lucide-react";
import { toast } from "sonner";
import {
  createCustomerFeedbackToken,
  createProviderFeedbackToken,
} from "@/actions/feedback-actions";
import FeedbackLinkModal from "@/components/dashboard/FeedbackLinkModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ApiCustomerFeedback, ApiProviderFeedback } from "@/types/feedback";
import { formatRelativeDate, getPersonName, sentimentClasses } from "./utils";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

const toAbsoluteUrl = (url: string) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${window.location.origin}${url.startsWith("/") ? url : `/${url}`}`;
};

export default function DashboardFeedbackClient({
  customerFeedback,
  providerFeedback,
  customerError,
  providerError,
  allowLinkActions = true,
}: {
  customerFeedback: ApiCustomerFeedback[];
  providerFeedback: ApiProviderFeedback[];
  customerError?: string;
  providerError?: string;
  allowLinkActions?: boolean;
}) {
  const t = useTranslations("DashboardFeedback");
  const locale = useLocale();
  const [activeTab, setActiveTab] = useState("customer");
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkModalTitle, setLinkModalTitle] = useState(t("modal.defaultTitle"));
  const [linkModalDescription, setLinkModalDescription] = useState("");
  const [feedbackLink, setFeedbackLink] = useState("");
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const labels = {
    source: {
      mira_followup: t("labels.source.mira_followup"),
      qr_code: t("labels.source.qr_code"),
      manual_link: t("labels.source.manual_link"),
      public_link: t("labels.source.public_link"),
      dashboard: t("labels.source.dashboard"),
    },
    bookingExperience: {
      great: t("labels.bookingExperience.great"),
      okay: t("labels.bookingExperience.okay"),
      confusing: t("labels.bookingExperience.confusing"),
    },
    likelihood: {
      definitely_use: t("labels.likelihood.definitely_use"),
      like_needs_small_improvements: t(
        "labels.likelihood.like_needs_small_improvements",
      ),
      interested_not_convinced: t("labels.likelihood.interested_not_convinced"),
      unsure: t("labels.likelihood.unsure"),
      would_not_use: t("labels.likelihood.would_not_use"),
    },
  };

  const generateBusinessCustomerLink = async () => {
    if (!allowLinkActions) {
      toast.info("Demo mode: feedback links are disabled.");
      return;
    }
    setLinkModalTitle(t("modal.customerTitle"));
    setLinkModalDescription(
      t("modal.customerDescription"),
    );
    setFeedbackLink("");
    setLinkModalOpen(true);
    setIsGeneratingLink(true);

    const result = await createCustomerFeedbackToken({ source: "public_link" });
    setIsGeneratingLink(false);

    if ("error" in result) {
      toast.error(result.error);
      setLinkModalOpen(false);
      return;
    }

    setFeedbackLink(toAbsoluteUrl(result.data.url));
  };

  const generateBusinessProviderLink = async () => {
    if (!allowLinkActions) {
      toast.info("Demo mode: feedback links are disabled.");
      return;
    }
    setLinkModalTitle(t("modal.providerTitle"));
    setLinkModalDescription(
      t("modal.providerDescription"),
    );
    setFeedbackLink("");
    setLinkModalOpen(true);
    setIsGeneratingLink(true);

    const result = await createProviderFeedbackToken({ source: "public_link" });
    setIsGeneratingLink(false);

    if ("error" in result) {
      toast.error(result.error);
      setLinkModalOpen(false);
      return;
    }

    setFeedbackLink(toAbsoluteUrl(result.data.url));
  };

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={{
        animate: {
          transition: {
            staggerChildren: 0.05,
          },
        },
      }}
    >
      <FeedbackLinkModal
        open={linkModalOpen}
        onOpenChange={setLinkModalOpen}
        title={linkModalTitle}
        description={linkModalDescription}
        url={feedbackLink}
        isLoading={isGeneratingLink}
      />

      <motion.div
        className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"
        variants={fadeInUp}
      >
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            {t("heading")}
          </h1>
          <p className="text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={generateBusinessCustomerLink}
            disabled={isGeneratingLink || !allowLinkActions}
          >
            {isGeneratingLink ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <QrCode className="h-4 w-4" />
            )}
            {t("actions.customerPublicLink")}
          </Button>
          <Button
            type="button"
            className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
            onClick={generateBusinessProviderLink}
            disabled={isGeneratingLink || !allowLinkActions}
          >
            {isGeneratingLink ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <QrCode className="h-4 w-4" />
            )}
            {t("actions.providerPublicLink")}
          </Button>
        </div>
      </motion.div>

      <motion.div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" variants={fadeInUp}>
        {[
          [t("stats.customerFeedback"), customerFeedback.length],
          [t("stats.providerFeedback"), providerFeedback.length],
          [
            t("stats.greatExperiences"),
            customerFeedback.filter((item) => item.bookingExperience === "great")
              .length,
          ],
          [
            t("stats.definitelyUse"),
            providerFeedback.filter(
              (item) => item.likelihoodOfUse === "definitely_use",
            ).length,
          ],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {value}
            </p>
          </div>
        ))}
      </motion.div>

      <motion.div variants={fadeInUp}>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="customer" className="gap-2">
              <MessageSquareText className="h-4 w-4" />
              {t("tabs.customer")}
            </TabsTrigger>
            <TabsTrigger value="provider" className="gap-2">
              <Store className="h-4 w-4" />
              {t("tabs.provider")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="customer" className="mt-0">
            <div className="rounded-xl border border-border bg-card">
              <div className="border-b border-border p-4">
                <h2 className="font-medium text-foreground">
                  {t("customerTable.title")}
                </h2>
                {customerError ? (
                  <p className="mt-1 text-sm text-destructive">
                    {customerError}
                  </p>
                ) : null}
              </div>
              {customerFeedback.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("customerTable.columns.customer")}</TableHead>
                      <TableHead>{t("customerTable.columns.experience")}</TableHead>
                      <TableHead>{t("customerTable.columns.source")}</TableHead>
                      <TableHead>{t("customerTable.columns.wouldUseAgain")}</TableHead>
                      <TableHead>{t("customerTable.columns.attachments")}</TableHead>
                      <TableHead>{t("customerTable.columns.submitted")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customerFeedback.map((item) => (
                      <TableRow key={item._id}>
                        <TableCell>
                          <Link
                            href={`/dashboard/feedback/customer/${item._id}`}
                            className="font-medium text-foreground transition-colors hover:text-primary"
                          >
                            {getPersonName(
                              item.firstName,
                              item.lastName,
                              t("labels.anonymous"),
                            )}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {item.email || item.phoneNumber || "-"}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={sentimentClasses[item.bookingExperience]}
                          >
                            {labels.bookingExperience[item.bookingExperience]}
                          </Badge>
                        </TableCell>
                        <TableCell>{labels.source[item.source]}</TableCell>
                        <TableCell>{item.wouldUseAgain || "-"}</TableCell>
                        <TableCell>{item.attachments?.length || 0}</TableCell>
                        <TableCell>
                          {formatRelativeDate(item.createdAt, locale)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  {t("customerTable.empty")}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="provider" className="mt-0">
            <div className="rounded-xl border border-border bg-card">
              <div className="border-b border-border p-4">
                <h2 className="font-medium text-foreground">
                  {t("providerTable.title")}
                </h2>
                {providerError ? (
                  <p className="mt-1 text-sm text-destructive">
                    {providerError}
                  </p>
                ) : null}
              </div>
              {providerFeedback.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("providerTable.columns.provider")}</TableHead>
                      <TableHead>{t("providerTable.columns.shop")}</TableHead>
                      <TableHead>{t("providerTable.columns.likelihood")}</TableHead>
                      <TableHead>{t("providerTable.columns.source")}</TableHead>
                      <TableHead>{t("providerTable.columns.wouldPay")}</TableHead>
                      <TableHead>{t("providerTable.columns.submitted")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {providerFeedback.map((item) => (
                      <TableRow key={item._id}>
                        <TableCell>
                          <Link
                            href={`/dashboard/feedback/provider/${item._id}`}
                            className="font-medium text-foreground transition-colors hover:text-primary"
                          >
                            {getPersonName(
                              item.firstName,
                              item.lastName,
                              t("labels.anonymous"),
                            )}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {item.email || item.phoneNumber || "-"}
                          </p>
                        </TableCell>
                        <TableCell>{item.shopName || "-"}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={sentimentClasses[item.likelihoodOfUse]}
                          >
                            {labels.likelihood[item.likelihoodOfUse]}
                          </Badge>
                        </TableCell>
                        <TableCell>{labels.source[item.source]}</TableCell>
                        <TableCell>{item.wouldPay || "-"}</TableCell>
                        <TableCell>
                          {formatRelativeDate(item.createdAt, locale)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  {t("providerTable.empty")}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </motion.div>
    </motion.div>
  );
}
