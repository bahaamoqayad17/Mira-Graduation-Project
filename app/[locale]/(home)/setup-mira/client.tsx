"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CardElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { motion } from "framer-motion";
import PhoneInputWithCountrySelect from "react-phone-number-input";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Plus,
  Scissors,
  Sparkles,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import {
  activateSetupMira,
  createSetupMiraBillingSetupIntent,
  createSetupMiraBusiness,
  createSetupMiraUser,
  getSetupMiraStatus,
} from "@/actions/setup-mira-actions";
import Logo from "@/components/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SetupStep =
  | "welcome"
  | "user"
  | "business"
  | "role"
  | "availability"
  | "preferences"
  | "standard"
  | "billing"
  | "ready"
  | "activated";

type SetupIntentState = {
  stripeCustomerId: string;
  setupIntentId: string;
  clientSecret: string;
  paymentMethodId?: string;
};

type SetupMiraStatus = {
  businessId: string;
  activationStatus: string;
  liveBookingReady: boolean;
  tasks: {
    billing: boolean;
    availability: boolean;
    aiSettings: boolean;
    services: boolean;
    providers: boolean;
    calendar: boolean;
    phoneNumber: boolean;
  };
};

type SetupForm = {
  name: string;
  email: string;
  password: string;
  confirm_password: string;
  mobile_number: string;
  business_name: string;
  business_type: string;
  description: string;
  business_mobile_number: string;
  business_email: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  timezone: string;
  role: string;
  website: string;
  social_media_urls: string[];
  availabilityPreset: string;
  preferences: string[];
  acceptedStandard: boolean;
  cardholderName: string;
  billingAcknowledged: boolean;
  cardSaved: boolean;
};

type OptionItem = {
  key: string;
  title: string;
  description?: string;
};

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

const steps: SetupStep[] = [
  "welcome",
  "user",
  "business",
  "role",
  "availability",
  "preferences",
  "standard",
  "billing",
  "ready",
  "activated",
];

const businessTypes = ["barber", "esthetician", "massage", "wellness", "waxing", "other"];
const preferenceOptions = [
  "book",
  "reschedule",
  "cancel",
  "waitlists",
  "preferred_times",
  "service_questions",
  "client_information",
];
const standardPoints = [
  "welcome",
  "clarity",
  "preferences",
  "natural",
  "hospitality",
];
const availabilityPresets = ["standard", "extended", "weekend_friendly"];
const availabilityPreviewDays: Record<string, string[]> = {
  standard: ["monFri", "sat", "sun"],
  extended: ["monThu", "fri", "sat", "sun"],
  weekend_friendly: ["tueFri", "sat", "sun", "mon"],
};
const timezones = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Asia/Hebron",
];

const fadeInUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as const },
};

const hasCountryCodePhone = (value: string) => {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  return trimmed.startsWith("+") && digits.length >= 8;
};

const initialForm: SetupForm = {
  name: "",
  email: "",
  password: "",
  confirm_password: "",
  mobile_number: "",
  business_name: "",
  business_type: "barber",
  description: "",
  business_mobile_number: "",
  business_email: "",
  street: "",
  city: "",
  state: "",
  zip: "",
  country: "",
  timezone: "America/New_York",
  role: "",
  website: "",
  social_media_urls: [""],
  availabilityPreset: "standard",
  preferences: [],
  acceptedStandard: false,
  cardholderName: "",
  billingAcknowledged: false,
  cardSaved: false,
};

function ToggleCard({
  selected,
  title,
  description,
  onClick,
}: {
  selected: boolean;
  title: string;
  description?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-4 text-start transition-all ${
        selected
          ? "border-primary bg-primary/10 shadow-sm shadow-primary/10"
          : "border-border bg-background/60 hover:border-primary/35"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
            selected ? "border-primary bg-primary text-primary-foreground" : "border-border"
          }`}
        >
          {selected && <Check className="h-3 w-3" />}
        </span>
        <span>
          <span className="block font-medium text-foreground">{title}</span>
          {description && (
            <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
              {description}
            </span>
          )}
        </span>
      </div>
    </button>
  );
}

function SetupMiraStripeForm({
  cardholderName,
  setupIntentClientSecret,
  onError,
  onReady,
}: {
  cardholderName: string;
  setupIntentClientSecret: string;
  onError: (message: string | null) => void;
  onReady: (paymentMethodId: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const t = useTranslations("SetupMira");
  const [isConfirming, setIsConfirming] = useState(false);

  const confirmCard = async () => {
    if (!stripe || !elements) return;

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      onError(t("billing.card.confirmError"));
      return;
    }

    setIsConfirming(true);
    onError(null);

    const result = await stripe.confirmCardSetup(setupIntentClientSecret, {
      payment_method: {
        card: cardElement,
        billing_details: {
          name: cardholderName,
        },
      },
    });

    setIsConfirming(false);

    if (result.error) {
      onError(result.error.message || t("billing.card.confirmError"));
      return;
    }

    const setupIntent = result.setupIntent;
    const paymentMethod =
      typeof setupIntent?.payment_method === "string"
        ? setupIntent.payment_method
        : setupIntent?.payment_method?.id;

    if (setupIntent?.status !== "succeeded" || !paymentMethod) {
      onError(t("billing.card.confirmError"));
      return;
    }

    onReady(paymentMethod);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-border/70 bg-background px-4 py-3">
        <CardElement
          options={{
            style: {
              base: {
                color: "#f5f7fb",
                fontSize: "16px",
                fontFamily: "inherit",
                iconColor: "#94a3b8",
                "::placeholder": {
                  color: "#7c8597",
                },
              },
              invalid: {
                color: "#f87171",
                iconColor: "#f87171",
              },
            },
          }}
        />
      </div>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={confirmCard}
        disabled={!stripe || !elements || isConfirming || !cardholderName}
      >
        {isConfirming ? (
          <Loader2 className="me-2 h-4 w-4 animate-spin" />
        ) : (
          <CreditCard className="me-2 h-4 w-4" />
        )}
        {isConfirming ? t("billing.card.confirming") : t("billing.card.confirm")}
      </Button>
    </div>
  );
}

function BillingCardSetupPanel({
  cardholderName,
  onCardholderChange,
  businessId,
  setupIntent,
  isPreparing,
  isSaved,
  onError,
  onReady,
}: {
  cardholderName: string;
  onCardholderChange: (value: string) => void;
  businessId: string;
  setupIntent: SetupIntentState | null;
  isPreparing: boolean;
  isSaved: boolean;
  onError: (message: string | null) => void;
  onReady: (paymentMethodId: string) => void;
}) {
  const t = useTranslations("SetupMira");
  const resolvedBusinessId = businessId.trim();
  const resolvedCardholderName = cardholderName.trim();

  return (
    <div className="rounded-lg border border-border bg-background/60 p-5">
      <div className="space-y-2">
        <Label htmlFor="cardholderName">{t("billing.card.cardholder")}</Label>
        <Input
          id="cardholderName"
          value={cardholderName}
          placeholder={t("billing.card.cardholderPlaceholder")}
          onChange={(event) => onCardholderChange(event.target.value)}
        />
        <p className="text-xs text-muted-foreground">{t("billing.card.cardholderHelp")}</p>
      </div>

      <div className="mt-4 rounded-lg border border-dashed border-border bg-card/70 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium">{t("billing.card.placeholderTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("billing.card.placeholderDescription")}
            </p>
          </div>
          {isSaved ? (
            <Badge className="bg-success/10 text-success">{t("billing.card.saved")}</Badge>
          ) : null}
        </div>

        <div className="mt-5 rounded-md border border-border bg-background p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {t("billing.card.elementsTitle")}
          </p>
          <div className="mt-3 min-h-28 rounded-md border border-dashed border-border/70 bg-card/80 p-4 text-sm text-muted-foreground">
            {!stripePromise ? (
              <p>{t("billing.card.missingPublishableKey")}</p>
            ) : !resolvedBusinessId ? (
              <p>{t("billing.card.needsBusiness")}</p>
            ) : !resolvedCardholderName ? (
              <p>{t("billing.card.needsCardholder")}</p>
            ) : isPreparing ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <p>{t("billing.card.preparing")}</p>
              </div>
            ) : !setupIntent ? (
              <p>{t("billing.card.autoLoadHint")}</p>
            ) : isSaved ? (
              <div className="space-y-2">
                <p>{t("billing.card.readyDescription")}</p>
                <p>paymentMethodId: {setupIntent.paymentMethodId}</p>
              </div>
            ) : (
              <Elements stripe={stripePromise}>
                <SetupMiraStripeForm
                  cardholderName={cardholderName}
                  setupIntentClientSecret={setupIntent.clientSecret}
                  onError={onError}
                  onReady={onReady}
                />
              </Elements>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SetupMiraClient({
  initialSetupStatus,
}: {
  initialSetupStatus: SetupMiraStatus | null;
}) {
  const t = useTranslations("SetupMira");
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(
    initialSetupStatus?.activationStatus === "active"
      ? steps.indexOf("activated")
      : 0,
  );
  const [form, setForm] = useState<SetupForm>(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(
    initialSetupStatus?.businessId ?? null,
  );
  const [setupStatus, setSetupStatus] = useState<SetupMiraStatus | null>(
    initialSetupStatus,
  );
  const [billingSetupIntent, setBillingSetupIntent] =
    useState<SetupIntentState | null>(null);
  const [isPreparingBilling, setIsPreparingBilling] = useState(false);
  const [billingSetupRequestKey, setBillingSetupRequestKey] = useState<string | null>(null);
  const [activationRedirectTo, setActivationRedirectTo] = useState("/dashboard");
  const currentStep = steps[stepIndex];
  const progress = ((stepIndex + 1) / steps.length) * 100;

  const updateField = <K extends keyof SetupForm>(field: K, value: SetupForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const requestBillingSetupIntent = async ({
    targetBusinessId,
    targetCardholderName,
    setPreparing,
    setIntent,
    setRequestKey,
  }: {
    targetBusinessId: string;
    targetCardholderName: string;
    setPreparing: (value: boolean) => void;
    setIntent: (value: SetupIntentState | null) => void;
    setRequestKey: (value: string | null) => void;
  }) => {
    setPreparing(true);
    setError(null);

    const result = await createSetupMiraBillingSetupIntent({
      businessId: targetBusinessId,
      cardholderName: targetCardholderName,
    });

    setPreparing(false);

    if ("error" in result) {
      setRequestKey(null);
      setError(result.error || "We could not prepare the card setup. Please try again.");
      return;
    }

    setIntent({
      stripeCustomerId: result.data.stripeCustomerId,
      setupIntentId: result.data.setupIntentId,
      clientSecret: result.data.clientSecret,
    });
  };

  const updateUrl = (
    field: "social_media_urls",
    index: number,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: current[field].map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    }));
  };

  const addUrl = (field: "social_media_urls") => {
    setForm((current) => ({
      ...current,
      [field]: [...current[field], ""],
    }));
  };

  const removeUrl = (field: "social_media_urls", index: number) => {
    setForm((current) => {
      const nextUrls = current[field].filter((_, itemIndex) => itemIndex !== index);
      return {
        ...current,
        [field]: nextUrls.length > 0 ? nextUrls : [""],
      };
    });
  };

  const togglePreference = (value: string) => {
    setForm((current) => {
      const exists = current.preferences.includes(value);
      return {
        ...current,
        preferences: exists
          ? current.preferences.filter((item) => item !== value)
          : [...current.preferences, value],
      };
    });
  };

  const canContinue = useMemo(() => {
    if (currentStep === "user") {
      return Boolean(
        form.name &&
          form.email &&
          form.password &&
          form.confirm_password &&
          form.password === form.confirm_password &&
          hasCountryCodePhone(form.mobile_number),
      );
    }
    if (currentStep === "business") {
      return Boolean(
        form.business_name &&
          form.business_type &&
          hasCountryCodePhone(form.business_mobile_number) &&
          form.business_email &&
          form.timezone,
      );
    }
    if (currentStep === "role") return Boolean(form.role);
    if (currentStep === "availability") {
      return Boolean(form.availabilityPreset && form.timezone);
    }
    if (currentStep === "preferences") return form.preferences.length > 0;
    if (currentStep === "standard") return form.acceptedStandard;
    if (currentStep === "billing") {
      return Boolean(form.cardSaved && form.billingAcknowledged);
    }
    if (currentStep === "ready") {
      return Boolean(
        businessId &&
          billingSetupIntent?.setupIntentId &&
          billingSetupIntent?.stripeCustomerId &&
          billingSetupIntent?.clientSecret &&
          billingSetupIntent?.paymentMethodId &&
          form.billingAcknowledged &&
          form.acceptedStandard &&
          form.preferences.length > 0,
      );
    }
    return true;
  }, [billingSetupIntent, businessId, currentStep, form]);

  useEffect(() => {
    if (currentStep !== "billing" || !stripePromise) return;
    const resolvedBusinessId = (businessId ?? "").trim();
    const resolvedCardholderName = form.cardholderName.trim();

    if (!resolvedBusinessId || !resolvedCardholderName) return;
    if (billingSetupIntent || form.cardSaved || isPreparingBilling) return;

    const requestKey = `${resolvedBusinessId}:${resolvedCardholderName}`;
    if (billingSetupRequestKey === requestKey) return;

    const timeoutId = window.setTimeout(() => {
      setBillingSetupRequestKey(requestKey);
      void requestBillingSetupIntent({
        targetBusinessId: resolvedBusinessId,
        targetCardholderName: resolvedCardholderName,
        setPreparing: setIsPreparingBilling,
        setIntent: setBillingSetupIntent,
        setRequestKey: setBillingSetupRequestKey,
      });
    }, 2500);

    return () => window.clearTimeout(timeoutId);
  }, [
    billingSetupIntent,
    billingSetupRequestKey,
    currentStep,
    businessId,
    form.cardSaved,
    form.cardholderName,
    isPreparingBilling,
  ]);

  const goNext = async () => {
    if (!canContinue) return;

    if (currentStep === "user") {
      setIsSubmitting(true);
      setError(null);

      const result = await createSetupMiraUser({
        name: form.name.trim(),
        email: form.email.trim(),
        mobile_number: form.mobile_number.trim(),
        password: form.password,
        confirm_password: form.confirm_password,
      });

      setIsSubmitting(false);

      if ("error" in result) {
        setError(result.error || "We could not create your account. Please try again.");
        return;
      }
    }

    if (currentStep === "availability") {
      setIsSubmitting(true);
      setError(null);

      const result = await createSetupMiraBusiness({
        business_name: form.business_name.trim(),
        business_type: form.business_type,
        description: form.description.trim() || undefined,
        business_mobile_number: form.business_mobile_number.trim(),
        business_email: form.business_email.trim(),
        address: {
          street: form.street.trim() || undefined,
          city: form.city.trim() || undefined,
          state: form.state.trim() || undefined,
          zip: form.zip.trim() || undefined,
          country: form.country.trim() || undefined,
        },
        timezone: form.timezone,
        ownerRole: "owner",
        website: form.website.trim() || undefined,
        social_media_urls: form.social_media_urls
          .map((url) => url.trim())
          .filter(Boolean),
        availability: {
          preset: form.availabilityPreset as
            | "standard"
            | "extended"
            | "weekend_friendly"
            | "custom",
          timezone: form.timezone,
        },
      });

      setIsSubmitting(false);

      if ("error" in result) {
        setError(result.error || "We could not create your business. Please try again.");
        return;
      }

      if (result.data.businessId) {
        setBusinessId(result.data.businessId);
      }

      setSetupStatus(result.data.response.setupStatus
        ? {
            businessId:
              result.data.businessId ??
              result.data.response.business.id,
            activationStatus: result.data.response.business.status,
            liveBookingReady: false,
            tasks: result.data.response.setupStatus,
          }
        : null);
    }

    if (currentStep === "billing" && !form.cardSaved) {
      setError(t("billing.card.incomplete"));
      return;
    }

    if (currentStep === "billing" && form.cardSaved) {
      const statusResult = await getSetupMiraStatus();
      if (!("error" in statusResult)) {
        setSetupStatus(statusResult.data);
      }
    }

    if (currentStep === "ready") {
      if (!businessId || !billingSetupIntent?.paymentMethodId) return;

      setIsSubmitting(true);
      setError(null);

      const result = await activateSetupMira({
        businessId,
        preferences: form.preferences,
        miraStandard: {
          accepted: form.acceptedStandard,
          version: "2026-06-setup-standard-v1",
        },
        billing: {
          setupIntentId: billingSetupIntent.setupIntentId,
          paymentMethodId: billingSetupIntent.paymentMethodId,
          stripeCustomerId: billingSetupIntent.stripeCustomerId,
          billingAcknowledged: form.billingAcknowledged,
          billingTermsVersion: "2026-06-mira-provider-seat-usage-v1",
        },
      });

      setIsSubmitting(false);

      if ("error" in result) {
        setError(result.error || "We could not activate your MIRA setup. Please try again.");
        return;
      }

      setActivationRedirectTo(result.data.redirectTo || "/dashboard");
      const statusResult = await getSetupMiraStatus();
      if ("error" in statusResult) {
        setSetupStatus((current) => ({
          businessId: result.data.business.id,
          activationStatus: result.data.business.status,
          liveBookingReady: current?.liveBookingReady ?? false,
          tasks:
            current?.tasks ?? {
              billing: true,
              availability: true,
              aiSettings: true,
              services: false,
              providers: false,
              calendar: false,
              phoneNumber: false,
            },
        }));
      } else {
        setSetupStatus(statusResult.data);
      }
      setStepIndex(steps.indexOf("activated"));
      return;
    }

    if (currentStep === "activated") {
      router.push(activationRedirectTo);
      return;
    }

    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
  };

  const goBack = () => {
    setStepIndex((current) => Math.max(current - 1, 0));
  };

  return (
    <section
      className="relative min-h-screen overflow-hidden px-6 pb-20 pt-28"
      data-business-id={businessId ?? ""}
    >
      <div className="absolute inset-0 bg-gradient-radial opacity-60" />
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(var(--foreground) / 0.45) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground) / 0.45) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="container relative mx-auto max-w-5xl">
        <motion.div className="mb-8" {...fadeInUp}>
          <div className="mb-5 flex items-center justify-center">
            <Logo size={64} />
          </div>
          <div className="mx-auto max-w-xl text-center">
            <Badge variant="outline" className="mb-4 bg-card/80">
              {t("badge")}
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
              {t(`steps.${currentStep}.title`)}
            </h1>
            <p className="mt-4 text-muted-foreground">
              {t(`steps.${currentStep}.subtitle`)}
            </p>
          </div>
          <div className="mx-auto mt-7 max-w-xl">
            <Progress value={progress} className="h-2" />
            <div className="mt-3 flex justify-between text-xs text-muted-foreground">
              <span>{t("progress", { current: stepIndex + 1, total: steps.length })}</span>
              <span>{Math.round(progress)}%</span>
            </div>
          </div>
        </motion.div>

        <motion.div key={currentStep} {...fadeInUp}>
          <Card className="border-border/70 bg-card/85 shadow-xl shadow-primary/5 backdrop-blur">
            <CardContent className="p-5 sm:p-8">
              {error ? (
                <div className="mb-6 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              ) : null}

              {setupStatus &&
              setupStatus.activationStatus !== "active" &&
              currentStep !== "activated" ? (
                <div className="mb-6 rounded-lg border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-muted-foreground">
                  {t("resume.inProgress")}
                </div>
              ) : null}

              {currentStep === "welcome" && (
                <div className="mx-auto max-w-3xl text-center">
                  <div className="text-center">
                  <blockquote className="mx-auto max-w-2xl text-2xl font-medium leading-tight text-foreground sm:text-4xl">
                    “{t("quote.text")}”
                  </blockquote>
                  <p className="mt-3 text-sm text-muted-foreground">{t("quote.author")}</p>
                  <div className="mt-8 space-y-4 text-lg leading-relaxed text-muted-foreground">
                    <p>{t("welcome.p1")}</p>
                    <p>{t("welcome.p2")}</p>
                  </div>
                  </div>

                </div>
              )}

              {currentStep === "user" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">{t("user.fields.name")}</Label>
                    <Input
                      id="name"
                      value={form.name}
                      onChange={(event) => {
                        const nextName = event.target.value;
                        updateField("name", nextName);
                        if (!form.cardholderName || form.cardholderName === form.name) {
                          updateField("cardholderName", nextName);
                        }
                      }}
                      autoComplete="name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">{t("user.fields.email")}</Label>
                    <Input
                      id="email"
                      type="email"
                      value={form.email}
                      onChange={(event) => updateField("email", event.target.value)}
                      autoComplete="email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="mobile_number">{t("user.fields.mobile_number")}</Label>
                    <PhoneInputWithCountrySelect
                      value={form.mobile_number}
                      onChange={(value) => updateField("mobile_number", value || "")}
                      placeholder={t("user.placeholders.mobile_number")}
                      defaultCountry="US"
                      international
                      className="lucien-phone-input h-10"
                    />
                    <p className="text-xs text-muted-foreground">{t("user.help.phone")}</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">{t("user.fields.password")}</Label>
                    <Input
                      id="password"
                      type="password"
                      value={form.password}
                      onChange={(event) => updateField("password", event.target.value)}
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="space-y-2 sm:col-start-2">
                    <Label htmlFor="confirm_password">
                      {t("user.fields.confirm_password")}
                    </Label>
                    <Input
                      id="confirm_password"
                      type="password"
                      value={form.confirm_password}
                      onChange={(event) =>
                        updateField("confirm_password", event.target.value)
                      }
                      autoComplete="new-password"
                    />
                    {form.confirm_password && form.password !== form.confirm_password ? (
                      <p className="text-xs text-destructive">
                        {t("user.errors.passwordsMismatch")}
                      </p>
                    ) : null}
                  </div>
                </div>
              )}

              {currentStep === "business" && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(["business_name", "business_mobile_number", "business_email"] as const).map(
                      (field) => (
                        <div
                          key={field}
                          className="space-y-2"
                        >
                          <Label htmlFor={field}>{t(`business.fields.${field}`)}</Label>
                          {field === "business_mobile_number" ? (
                            <PhoneInputWithCountrySelect
                              value={form.business_mobile_number}
                              onChange={(value) =>
                                updateField("business_mobile_number", value || "")
                              }
                              placeholder={t("business.placeholders.business_mobile_number")}
                              defaultCountry="US"
                              international
                              className="lucien-phone-input h-10"
                            />
                          ) : (
                            <Input
                              id={field}
                              type={field === "business_email" ? "email" : "text"}
                              value={form[field]}
                              onChange={(event) => updateField(field, event.target.value)}
                              autoComplete={
                                field === "business_email" ? "email" : undefined
                              }
                            />
                          )}
                          {field === "business_mobile_number" ? (
                            <p className="text-xs text-muted-foreground">
                              {t("business.help.phone")}
                            </p>
                          ) : null}
                        </div>
                      ),
                    )}
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="description">
                        {t("business.fields.description")}
                      </Label>
                      <Textarea
                        id="description"
                        value={form.description}
                        onChange={(event) =>
                          updateField("description", event.target.value)
                        }
                        className="min-h-28"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>{t("business.fields.business_type")}</Label>
                      <Select
                        value={form.business_type}
                        onValueChange={(value) => updateField("business_type", value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {businessTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {t(`businessTypes.${type}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>{t("business.fields.timezone")}</Label>
                      <Select
                        value={form.timezone}
                        onValueChange={(value) => updateField("timezone", value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {timezones.map((timezone) => (
                            <SelectItem key={timezone} value={timezone}>
                              {timezone}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {(["street", "city", "state", "zip", "country"] as const).map((field) => (
                      <div key={field} className="space-y-2">
                        <Label htmlFor={field}>{t(`business.fields.${field}`)}</Label>
                        <Input
                          id={field}
                          value={form[field]}
                          onChange={(event) => updateField(field, event.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {currentStep === "role" && (
                <div className="space-y-6">
                  <div className="grid gap-3 md:grid-cols-3">
                    {(t.raw("role.options") as OptionItem[]).map((option) => (
                      <ToggleCard
                        key={option.key}
                        selected={form.role === option.key}
                        title={option.title}
                        description={option.description}
                        onClick={() => updateField("role", option.key)}
                      />
                    ))}
                  </div>
                  <div className="grid gap-5 lg:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="website">{t("business.fields.website")}</Label>
                      <Input
                        id="website"
                        value={form.website}
                        onChange={(event) => updateField("website", event.target.value)}
                        placeholder={t("business.placeholders.website")}
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <Label>{t("business.fields.social_media_urls")}</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => addUrl("social_media_urls")}
                        >
                          <Plus className="me-2 h-4 w-4" />
                          {t("business.actions.addUrl")}
                        </Button>
                      </div>
                      {form.social_media_urls.map((url, index) => (
                        <div key={`social-${index}`} className="flex gap-2">
                          <Input
                            value={url}
                            onChange={(event) =>
                              updateUrl("social_media_urls", index, event.target.value)
                            }
                            placeholder={t("business.placeholders.social")}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => removeUrl("social_media_urls", index)}
                            aria-label={t("business.actions.removeUrl")}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {currentStep === "preferences" && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {preferenceOptions.map((preference) => (
                    <ToggleCard
                      key={preference}
                      selected={form.preferences.includes(preference)}
                      title={t(`preferences.options.${preference}`)}
                      onClick={() => togglePreference(preference)}
                    />
                  ))}
                </div>
              )}

              {currentStep === "availability" && (
                <div className="mx-auto max-w-4xl space-y-6">
                  <div className="grid gap-3 md:grid-cols-3">
                    {availabilityPresets.map((preset) => (
                      <ToggleCard
                        key={preset}
                        selected={form.availabilityPreset === preset}
                        title={t(`availability.presets.${preset}.title`)}
                        description={t(`availability.presets.${preset}.description`)}
                        onClick={() => updateField("availabilityPreset", preset)}
                      />
                    ))}
                  </div>
                  <div className="grid gap-4 rounded-lg border border-border bg-background/60 p-4 sm:grid-cols-[1fr_1.2fr]">
                    <div className="space-y-2">
                      <Label>{t("availability.timezone")}</Label>
                      <Select
                        value={form.timezone}
                        onValueChange={(value) => updateField("timezone", value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {timezones.map((timezone) => (
                            <SelectItem key={timezone} value={timezone}>
                              {timezone}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="rounded-lg border border-border bg-card/80 p-4">
                      <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                        <CalendarDays className="h-4 w-4 text-primary" />
                        {t("availability.preview.title")}
                      </div>
                      <div className="space-y-2 text-sm text-muted-foreground">
                        {availabilityPreviewDays[form.availabilityPreset].map((item) => (
                          <div key={item} className="flex justify-between gap-3">
                            <span>
                              {t(`availability.preview.${form.availabilityPreset}.${item}.label`)}
                            </span>
                            <span className="font-medium text-foreground">
                              {t(`availability.preview.${form.availabilityPreset}.${item}.value`)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {t("availability.note")}
                  </p>
                </div>
              )}

              {currentStep === "standard" && (
                <div className="mx-auto max-w-3xl">
                  <div className="rounded-lg border border-primary/20 bg-primary/10 p-5">
                    <p className="text-xl font-medium leading-relaxed">{t("standard.philosophy")}</p>
                  </div>
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {standardPoints.map((point) => (
                      <div key={point} className="flex gap-3 rounded-lg border border-border bg-background/60 p-3">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {t(`standard.points.${point}`)}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex items-start gap-3 rounded-lg border border-border bg-background/60 p-4">
                    <Checkbox
                      id="acceptedStandard"
                      checked={form.acceptedStandard}
                      onCheckedChange={(checked) => updateField("acceptedStandard", checked === true)}
                    />
                    <Label htmlFor="acceptedStandard" className="text-sm leading-relaxed text-muted-foreground">
                      {t("standard.accept")}
                    </Label>
                  </div>
                </div>
              )}

              {currentStep === "billing" && (
                <div className="mx-auto max-w-4xl">
                  <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                    <div className="rounded-lg border border-primary/20 bg-primary/10 p-5">
                      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-background/70">
                        <CreditCard className="h-5 w-5 text-primary" />
                      </div>
                      <h2 className="text-2xl font-semibold">{t("billing.summary.title")}</h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {t("billing.summary.description")}
                      </p>
                      <div className="mt-5 space-y-3">
                        {["base", "usage", "monthly"].map((item) => (
                          <div
                            key={item}
                            className="flex justify-between gap-4 rounded-md border border-border/70 bg-background/60 p-3 text-sm"
                          >
                            <span className="text-muted-foreground">
                              {t(`billing.summary.items.${item}.label`)}
                            </span>
                            <span className="font-medium text-foreground">
                              {t(`billing.summary.items.${item}.value`)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-lg border border-border bg-background/60 p-5">
                      <BillingCardSetupPanel
                        cardholderName={form.cardholderName}
                        onCardholderChange={(value) => {
                          updateField("cardholderName", value);
                          setBillingSetupIntent(null);
                          setBillingSetupRequestKey(null);
                          updateField("cardSaved", false);
                        }}
                        businessId={businessId ?? ""}
                        setupIntent={billingSetupIntent}
                        isPreparing={isPreparingBilling}
                        isSaved={form.cardSaved}
                        onError={setError}
                        onReady={(paymentMethodId) => {
                          setBillingSetupIntent((current) =>
                            current ? { ...current, paymentMethodId } : current,
                          );
                          updateField("cardSaved", true);
                        }}
                      />
                      <div className="mt-4 flex items-start gap-3 rounded-lg border border-border bg-card/70 p-4">
                        <Checkbox
                          id="billingAcknowledged"
                          checked={form.billingAcknowledged}
                          onCheckedChange={(checked) =>
                            updateField("billingAcknowledged", checked === true)
                          }
                        />
                        <Label
                          htmlFor="billingAcknowledged"
                          className="text-sm leading-relaxed text-muted-foreground"
                        >
                          {t("billing.acknowledgement")}
                        </Label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentStep === "ready" && (
                <div className="mx-auto max-w-2xl text-center">
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <Loader2 className="h-7 w-7 animate-spin text-primary" />
                  </div>
                  <p className="text-lg leading-relaxed text-muted-foreground">{t("ready.body")}</p>
                  {billingSetupIntent ? (
                    <p className="mt-3 text-sm text-muted-foreground">
                      {t("ready.stripeReady")}
                    </p>
                  ) : null}
                  <div className="mt-8 grid gap-3 sm:grid-cols-3">
                    {["bookings", "waitlists", "conversations"].map((item) => (
                      <div key={item} className="rounded-lg border border-border bg-background/60 p-4">
                        <Clock className="mx-auto mb-2 h-4 w-4 text-primary" />
                        <p className="text-sm font-medium">{t(`ready.items.${item}`)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {currentStep === "activated" && (
                <div className="mx-auto max-w-3xl text-center">
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
                    <CheckCircle2 className="h-7 w-7 text-success" />
                  </div>
                  <p className="text-lg leading-relaxed text-muted-foreground">{t("activated.body")}</p>
                  {setupStatus ? (
                    <div className="mt-8 rounded-lg border border-border bg-background/60 p-5 text-start">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <p className="font-medium text-foreground">
                          {t("activated.checklistTitle")}
                        </p>
                        <Badge variant={setupStatus.liveBookingReady ? "default" : "outline"}>
                          {setupStatus.liveBookingReady
                            ? t("activated.readyForLive")
                            : t("activated.needsMoreSetup")}
                        </Badge>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {(
                          [
                            "billing",
                            "availability",
                            "services",
                            "providers",
                            "calendar",
                            "phoneNumber",
                          ] as const
                        ).map((taskKey) => {
                          const complete = setupStatus.tasks[taskKey];

                          return (
                            <div
                              key={taskKey}
                              className="flex items-center gap-3 rounded-md border border-border/70 bg-card/70 px-3 py-2"
                            >
                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-full ${
                                  complete
                                    ? "bg-success/10 text-success"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                <Check className="h-3 w-3" />
                              </span>
                              <span className="text-sm text-foreground">
                                {t(`checklist.${taskKey}`)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    <Button asChild size="lg" variant="outline">
                      <Link href="/dashboard/explore-mira">
                        <Sparkles className="me-2 h-4 w-4" />
                        {t("activated.actions.explore")}
                      </Link>
                    </Button>
                    <Button asChild size="lg" className="btn-gradient">
                      <Link href="/dashboard">
                        <Scissors className="me-2 h-4 w-4" />
                        {t("activated.actions.dashboard")}
                      </Link>
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={goBack}
            disabled={stepIndex === 0 || isSubmitting || currentStep === "activated"}
          >
            <ArrowLeft className="me-2 h-4 w-4" />
            {t("actions.back")}
          </Button>
          {currentStep !== "activated" ? (
            <Button
              type="button"
              onClick={goNext}
              disabled={!canContinue || isSubmitting}
              className="btn-gradient"
            >
              {isSubmitting ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : null}
              {currentStep === "ready" ? t("actions.activate") : t("actions.continue")}
              <ArrowRight className="ms-2 h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" onClick={goNext} className="btn-gradient" disabled={isSubmitting}>
              {t("activated.actions.dashboard")}
              <ArrowRight className="ms-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
