import Logo from "@/components/Logo";
import { getTranslations } from "next-intl/server";
import { validateProviderFeedbackToken } from "@/actions/feedback-actions";
import ProviderFeedbackForm from "./ProviderFeedbackForm";
import type { FeedbackSource } from "@/types/feedback";

type ProviderFeedbackPageProps = {
  searchParams?: Promise<{
    token?: string;
    business?: string;
    providerUser?: string;
    providerMember?: string;
    source?: FeedbackSource;
  }>;
};

export default async function ProviderFeedbackPage({
  searchParams,
}: ProviderFeedbackPageProps) {
  const t = await getTranslations("ProviderFeedbackPage");
  const params = searchParams ? await searchParams : {};
  const token = params.token?.trim();
  const validation = await validateProviderFeedbackToken(token);
  const hasInvalidToken = Boolean(token) && !validation.valid;

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-8">
        <div className="mb-8 flex items-center gap-2.5">
          <Logo size={32} />
          <span className="font-semibold tracking-[0.18em] text-foreground">
            MIRA
          </span>
        </div>

        <div className="grid flex-1 items-start gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-center">
          <section className="space-y-5">
            <div className="inline-flex rounded-full border border-primary/20 bg-gradient-to-r from-primary/10 to-accent/10 px-3 py-1.5 text-xs font-medium">
              <span className="gradient-text">
                {validation.valid ? t("badge.valid") : t("badge.public")}
              </span>
            </div>
            <div>
              <h1 className="text-3xl font-medium tracking-tight text-foreground md:text-4xl">
                {t("heading")}
              </h1>
              <p className="mt-3 text-muted-foreground">
                {t("description")}
              </p>
            </div>

            {validation.valid ? (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
                {t("connected.before")}{" "}
                {validation.providerSpecific
                  ? t("connected.provider")
                  : validation.businessSpecific
                    ? t("connected.business")
                    : t("connected.campaign")}
                {t("connected.after")}
              </div>
            ) : null}

            {hasInvalidToken ? (
              <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
                {t("invalidToken")}
              </div>
            ) : null}
          </section>

          <ProviderFeedbackForm
            feedbackToken={validation.valid ? token : undefined}
            source={validation.valid ? validation.source : params.source}
            business={validation.valid ? undefined : params.business}
            providerUser={validation.valid ? undefined : params.providerUser}
            providerMember={validation.valid ? undefined : params.providerMember}
            shouldCollectContact={!validation.valid || !validation.providerSpecific}
          />
        </div>
      </div>
    </main>
  );
}
