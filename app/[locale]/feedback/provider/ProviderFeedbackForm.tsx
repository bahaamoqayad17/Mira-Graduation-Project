"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Paperclip,
  Send,
} from "lucide-react";
import { submitProviderFeedback } from "@/actions/feedback-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { FeedbackSource } from "@/types/feedback";

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "pdf",
  "mp4",
  "mov",
  "webm",
];

type ProviderFeedbackFormProps = {
  feedbackToken?: string;
  source?: FeedbackSource;
  business?: string;
  providerUser?: string;
  providerMember?: string;
  shouldCollectContact: boolean;
};

const sourceIsAllowed = (source?: string): source is FeedbackSource =>
  source === "mira_followup" ||
  source === "qr_code" ||
  source === "manual_link" ||
  source === "public_link" ||
  source === "dashboard";

const getFileExtension = (fileName: string) =>
  fileName.split(".").pop()?.toLowerCase() ?? "";

export default function ProviderFeedbackForm({
  feedbackToken,
  source,
  business,
  providerUser,
  providerMember,
  shouldCollectContact,
}: ProviderFeedbackFormProps) {
  const t = useTranslations("ProviderFeedbackForm");
  const safeT = (key: string, fallback: string) => {
    try {
      return t(key as Parameters<typeof t>[0]);
    } catch {
      return fallback;
    }
  };
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [step, setStep] = useState<1 | 2>(1);

  const resolvedSource = useMemo<FeedbackSource>(() => {
    if (feedbackToken) return sourceIsAllowed(source) ? source : "qr_code";
    return sourceIsAllowed(source) ? source : "public_link";
  }, [feedbackToken, source]);

  const validateFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return null;
    if (files.length > MAX_FILES) {
      return t("errors.maxFiles", { count: MAX_FILES });
    }

    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_SIZE) {
        return t("errors.fileTooLarge", { file: file.name });
      }
      if (!ALLOWED_EXTENSIONS.includes(getFileExtension(file.name))) {
        return t("errors.unsupportedFile", { file: file.name });
      }
    }

    return null;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const files =
      (form.elements.namedItem("attachments") as HTMLInputElement | null)
        ?.files ?? null;
    const fileError = validateFiles(files);
    if (fileError) {
      setError(fileError);
      return;
    }

    setIsSubmitting(true);
    const result = await submitProviderFeedback(formData);
    setIsSubmitting(false);

    if ("error" in result) {
      setError(result.error);
      return;
    }

    setIsSubmitted(true);
  };

  const handleNextStep = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setError(null);
    setStep(2);
  };

  if (isSubmitted) {
    return (
      <section className="rounded-xl border border-border bg-card p-8 text-center shadow-ambient">
        <CheckCircle2 className="mx-auto mb-4 h-11 w-11 text-primary" />
        <h2 className="text-xl font-medium text-foreground">
          {t("success.title")}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {t("success.description")}
        </p>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-border bg-card p-5 shadow-ambient md:p-6"
    >
      <input type="hidden" name="source" value={resolvedSource} />
      {feedbackToken ? (
        <input type="hidden" name="feedbackToken" value={feedbackToken} />
      ) : null}
      {business && !feedbackToken ? (
        <input type="hidden" name="business" value={business} />
      ) : null}
      {providerUser && !feedbackToken ? (
        <input type="hidden" name="providerUser" value={providerUser} />
      ) : null}
      {providerMember && !feedbackToken ? (
        <input type="hidden" name="providerMember" value={providerMember} />
      ) : null}

      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background/50 px-4 py-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              {safeT("steps.stepLabel", "Step")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {step === 1
                ? safeT("steps.contact", "Contact details")
                : safeT("steps.feedback", "Feedback details")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-8 rounded-full ${
                step === 1 ? "bg-primary" : "bg-primary/30"
              }`}
            />
            <span
              className={`h-2.5 w-8 rounded-full ${
                step === 2 ? "bg-primary" : "bg-primary/30"
              }`}
            />
          </div>
        </div>

        {step === 1 ? (
          <div className="space-y-5">
            {shouldCollectContact ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">{t("fields.firstName")}</Label>
                    <Input
                      id="firstName"
                      name="firstName"
                      autoComplete="given-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">{t("fields.lastName")}</Label>
                    <Input
                      id="lastName"
                      name="lastName"
                      autoComplete="family-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shopName">{t("fields.shopName")}</Label>
                    <Input id="shopName" name="shopName" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="instagram">{t("fields.instagram")}</Label>
                    <Input
                      id="instagram"
                      name="instagram"
                      placeholder="@yourshop"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">{t("fields.city")}</Label>
                    <Input id="city" name="city" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">
                      {t("fields.phoneNumber")}
                    </Label>
                    <Input
                      id="phoneNumber"
                      name="phoneNumber"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+15555555555"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">{t("fields.email")}</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="owner@example.com"
                  />
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-border bg-background/60 px-4 py-4 text-sm text-muted-foreground">
                {safeT(
                  "steps.noContact",
                  "Contact details are already tied to this feedback link. Continue to the feedback step.",
                )}
              </div>
            )}

            <div className="flex justify-end">
              <Button type="button" onClick={handleNextStep} className="h-11">
                {safeT("actions.next", "Next")}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="likelihoodOfUse">
                {t("fields.likelihoodOfUse")}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <select
                id="likelihoodOfUse"
                name="likelihoodOfUse"
                required
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
                defaultValue=""
              >
                <option value="" disabled>
                  {t("options.chooseOne")}
                </option>
                <option value="definitely_use">
                  {t("options.likelihood.definitely_use")}
                </option>
                <option value="like_needs_small_improvements">
                  {t("options.likelihood.like_needs_small_improvements")}
                </option>
                <option value="interested_not_convinced">
                  {t("options.likelihood.interested_not_convinced")}
                </option>
                <option value="unsure">{t("options.likelihood.unsure")}</option>
                <option value="would_not_use">
                  {t("options.likelihood.would_not_use")}
                </option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="savesTime">{t("fields.savesTime")}</Label>
                <select
                  id="savesTime"
                  name="savesTime"
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
                  defaultValue=""
                >
                  <option value="">{t("options.optional")}</option>
                  <option value="yes">{t("options.yesMaybeNo.yes")}</option>
                  <option value="maybe">{t("options.yesMaybeNo.maybe")}</option>
                  <option value="no">{t("options.yesMaybeNo.no")}</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="miraClarity">{t("fields.miraClarity")}</Label>
                <select
                  id="miraClarity"
                  name="miraClarity"
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
                  defaultValue=""
                >
                  <option value="">{t("options.optional")}</option>
                  <option value="yes">{t("options.miraClarity.yes")}</option>
                  <option value="mostly">
                    {t("options.miraClarity.mostly")}
                  </option>
                  <option value="sometimes_confusing">
                    {t("options.miraClarity.sometimes_confusing")}
                  </option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="likedMost">{t("fields.likedMost")}</Label>
              <Textarea
                id="likedMost"
                name="likedMost"
                className="min-h-24 resize-y"
                placeholder={t("placeholders.likedMost")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confusingOrNeedsImprovement">
                {t("fields.confusingOrNeedsImprovement")}
              </Label>
              <Textarea
                id="confusingOrNeedsImprovement"
                name="confusingOrNeedsImprovement"
                className="min-h-24 resize-y"
                placeholder={t("placeholders.confusingOrNeedsImprovement")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="oneThingForYes">
                {t("fields.oneThingForYes")}
              </Label>
              <Textarea
                id="oneThingForYes"
                name="oneThingForYes"
                className="min-h-24 resize-y"
                placeholder={t("placeholders.oneThingForYes")}
              />
            </div>

            <div className="space-y-2 rounded-lg border border-border bg-background/60 p-4">
              <Label htmlFor="attachments" className="flex items-center gap-2">
                <Paperclip className="h-4 w-4 text-primary" />
                {t("fields.attachments")}
              </Label>
              <Input
                id="attachments"
                name="attachments"
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,.pdf,.mp4,.mov,.webm"
                onChange={(event) =>
                  setFileNames(
                    Array.from(event.target.files ?? []).map(
                      (file) => file.name,
                    ),
                  )
                }
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("attachmentsDescription")}
              </p>
              {fileNames.length > 0 ? (
                <p className="text-xs text-foreground">{fileNames.join(", ")}</p>
              ) : null}
            </div>

            {error ? (
              <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
                className="h-11"
              >
                <ChevronLeft className="h-4 w-4" />
                {safeT("actions.back", "Back")}
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 bg-gradient-to-r from-primary to-accent hover:opacity-90"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("actions.sending")}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    {t("actions.submit")}
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </form>
  );
}
