import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, FileText } from "lucide-react";
import { getProviderFeedbackById } from "@/actions/feedback-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getAttachmentHref,
  getAttachmentName,
} from "@/lib/backend-assets";
import {
  formatExactDate,
  getPersonName,
  getRecordLabel,
  sentimentClasses,
} from "../../utils";

type ProviderFeedbackDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ProviderFeedbackDetailPage({
  params,
}: ProviderFeedbackDetailPageProps) {
  const { id } = await params;
  const t = await getTranslations("DashboardFeedback");
  const locale = await getLocale();
  const result = await getProviderFeedbackById(id);

  if ("error" in result) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4">
          <p className="text-destructive">{result.error}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/feedback">{t("actions.backToFeedback")}</Link>
        </Button>
      </div>
    );
  }

  const feedback = result.data;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Button asChild variant="ghost" className="-ml-3 mb-2">
          <Link href="/dashboard/feedback">
            <ArrowLeft className="h-4 w-4" />
            {t("actions.back")}
          </Link>
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              {getPersonName(
                feedback.firstName,
                feedback.lastName,
                t("labels.anonymous"),
              )}
            </h1>
            <p className="text-muted-foreground">
              {t("detail.providerSubmitted", {
                date: formatExactDate(feedback.createdAt, locale),
              })}
            </p>
          </div>
          <Badge
            variant="outline"
            className={sentimentClasses[feedback.likelihoodOfUse]}
          >
            {t(`labels.likelihood.${feedback.likelihoodOfUse}`)}
          </Badge>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-medium text-foreground">{t("detail.feedback")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Info label={t("detail.fields.source")} value={t(`labels.source.${feedback.source}`)} />
          <Info label={t("detail.fields.shop")} value={feedback.shopName || "-"} />
          <Info label={t("detail.fields.instagram")} value={feedback.instagram || "-"} />
          <Info label={t("detail.fields.city")} value={feedback.city || "-"} />
          <Info label={t("detail.fields.email")} value={feedback.email || "-"} />
          <Info label={t("detail.fields.phone")} value={feedback.phoneNumber || "-"} />
          <Info
            label={t("detail.fields.savesTime")}
            value={feedback.savesTime ? t(`labels.yesMaybeNo.${feedback.savesTime}`) : "-"}
          />
          <Info
            label={t("detail.fields.miraClarity")}
            value={
              feedback.miraClarity
                ? t(`labels.miraClarity.${feedback.miraClarity}`)
                : "-"
            }
          />
          <Info
            label={t("detail.fields.bookingAccuracy")}
            value={
              feedback.bookingAccuracy
                ? t(`labels.yesMostlyNo.${feedback.bookingAccuracy}`)
                : "-"
            }
          />
          <Info
            label={t("detail.fields.wouldPay")}
            value={feedback.wouldPay ? t(`labels.yesMaybeNo.${feedback.wouldPay}`) : "-"}
          />
          <Info label={t("detail.fields.business")} value={getRecordLabel(feedback.business)} />
          <Info
            label={t("detail.fields.providerUser")}
            value={getRecordLabel(feedback.providerUser)}
          />
          <Info
            label={t("detail.fields.providerMember")}
            value={getRecordLabel(feedback.providerMember)}
          />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-medium text-foreground">{t("detail.notes")}</h2>
        <div className="mt-4 grid gap-4">
          <LongText label={t("detail.fields.likedMost")} value={feedback.likedMost} />
          <LongText
            label={t("detail.fields.confusingOrNeedsImprovement")}
            value={feedback.confusingOrNeedsImprovement}
          />
          <LongText
            label={t("detail.fields.oneThingForYes")}
            value={feedback.oneThingForYes}
          />
        </div>
      </section>

      <Attachments
        attachments={feedback.attachments || []}
        imageBaseUrl={process.env.IMAGE_URL || ""}
        title={t("detail.attachments")}
        empty={t("detail.noAttachments")}
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 break-words font-medium text-foreground">{value}</p>
    </div>
  );
}

function LongText({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-foreground">
        {value || "-"}
      </p>
    </div>
  );
}

function Attachments({
  attachments,
  imageBaseUrl,
  title,
  empty,
}: {
  attachments: Record<string, unknown>[];
  imageBaseUrl: string;
  title: string;
  empty: string;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="font-medium text-foreground">{title}</h2>
      {attachments.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {attachments.map((attachment, index) => {
            const label = getAttachmentName(attachment, index);
            const href = getAttachmentHref(attachment, imageBaseUrl);

            return href ? (
              <a
                key={`${label}-${index}`}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <FileText className="h-4 w-4" />
                {label}
              </a>
            ) : (
              <span
                key={`${label}-${index}`}
                className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-muted-foreground"
              >
                <FileText className="h-4 w-4" />
                {label}
              </span>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}
