"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  Calendar,
  Save,
  ExternalLink,
  CheckCircle2,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import KnowledgeBaseSection from "./KnowledgeBaseSection";
import { ApiKnowledgeBaseItem } from "@/types/knowledge-base";
import { ApiBusiness, BusinessFormData } from "@/types/business";
import { getBusiness, updateBusiness } from "@/actions/business-actions";
import { useEffect } from "react";
import { toast } from "sonner";
import { Loader2, Briefcase } from "lucide-react";
import Image from "next/image";
import { connnectSquare, getStripeStatus } from "@/actions/auth-actions";

interface SettingsClientProps {
  initialKnowledgeBaseItems?: ApiKnowledgeBaseItem[];
  initialBusinessData?: ApiBusiness | null;
}

// Map calendar provider from API to UI
const mapCalendarProviderToUI = (
  provider?: "native" | "square" | "lucien-platform",
): string => {
  if (provider === "lucien-platform") return "lucien";
  return provider || "native";
};

// Map calendar provider from UI to API
const mapCalendarProviderToAPI = (
  provider: string,
): "native" | "square" | "lucien-platform" => {
  if (provider === "lucien") return "lucien-platform";
  if (provider === "square") return "square";
  return "native";
};

export default function SettingsClient({
  initialKnowledgeBaseItems = [],
  initialBusinessData,
}: SettingsClientProps) {
  const t = useTranslations("DashboardSettings");
  const [businessInfo, setBusinessInfo] = useState({
    name: initialBusinessData?.name || "",
    email: initialBusinessData?.email || "",
    phone: initialBusinessData?.mobile_number || "",
    twilioMobileNumber: initialBusinessData?.twilio?.mobileNumber || "",
    address: {
      street: initialBusinessData?.address?.street || "",
      city: initialBusinessData?.address?.city || "",
      state: initialBusinessData?.address?.state || "",
      zip: initialBusinessData?.address?.zip || "",
      country: initialBusinessData?.address?.country || "",
    },
    description: initialBusinessData?.description || "",
    business_type: initialBusinessData?.business_type || "",
  });

  const [integrations, setIntegrations] = useState({
    stripeConnected: !!initialBusinessData?.stripeConnectAccountId,
    calendarProvider: mapCalendarProviderToUI(
      initialBusinessData?.calendar_provider,
    ),
    squareConnected: initialBusinessData?.calendar_provider === "square",
    googleCalendarConnected: false,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [stripeStatus, setStripeStatus] = useState<{
    connected: boolean;
    onboardingUrl?: string;
  } | null>(null);

  // Load business data on mount if not provided
  useEffect(() => {
    if (!initialBusinessData) {
      setIsLoading(true);
      getBusiness()
        .then((result) => {
          if (result.success && result.data) {
            const business = result.data;
            setBusinessInfo({
              name: business.name || "",
              email: business.email || "",
              phone: business.mobile_number || "",
              twilioMobileNumber: business.twilio?.mobileNumber || "",
              address: {
                street: business.address?.street || "",
                city: business.address?.city || "",
                state: business.address?.state || "",
                zip: business.address?.zip || "",
                country: business.address?.country || "",
              },
              description: business.description || "",
              business_type: business.business_type || "",
            });
            setIntegrations({
              stripeConnected: !!business.stripeConnectAccountId,
              calendarProvider: mapCalendarProviderToUI(
                business.calendar_provider,
              ),
              squareConnected: business.calendar_provider === "square",
              googleCalendarConnected: false,
            });
          }
        })
        .catch((error) => {
          console.error("Error loading business data:", error);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [initialBusinessData]);

  useEffect(() => {
    if (!integrations.stripeConnected) {
      setStripeStatus(null);
      return;
    }

    let mounted = true;

    getStripeStatus(window.location.href)
      .then((result) => {
        if (!mounted || !result?.success || !result.data) return;

        setStripeStatus({
          connected: !!result.data.connected,
          onboardingUrl: result.data.onboardingUrl,
        });
      })
      .catch((error) => {
        console.error("Error fetching Stripe status:", error);
      });

    return () => {
      mounted = false;
    };
  }, [integrations.stripeConnected]);

  const handleSaveBusiness = async () => {
    setIsSaving(true);
    try {
      // Build address object, only include fields that have values
      const addressObj: NonNullable<BusinessFormData["address"]> = {};
      if (businessInfo.address.street?.trim())
        addressObj.street = businessInfo.address.street.trim();
      if (businessInfo.address.city?.trim())
        addressObj.city = businessInfo.address.city.trim();
      if (businessInfo.address.state?.trim())
        addressObj.state = businessInfo.address.state.trim();
      if (businessInfo.address.zip?.trim())
        addressObj.zip = businessInfo.address.zip.trim();
      if (businessInfo.address.country?.trim())
        addressObj.country = businessInfo.address.country.trim();

      const updateData: Partial<BusinessFormData> = {
        name: businessInfo.name.trim(),
        email: businessInfo.email.trim(),
        mobile_number: businessInfo.phone.trim(),
        description: businessInfo.description?.trim(),
        calendar_provider: mapCalendarProviderToAPI(
          integrations.calendarProvider,
        ),
      };

      // Add address if any field has a value
      if (Object.keys(addressObj).length > 0) {
        updateData.address = addressObj;
      }

      // Add optional fields if they have values
      if (businessInfo.business_type?.trim()) {
        updateData.business_type = businessInfo.business_type.trim();
      }

      const result = await updateBusiness(updateData);

      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(t("toasts.updateSuccess"));
      }
    } catch {
      toast.error(t("errors.saveFailed"));
    } finally {
      setIsSaving(false);
    }
  };

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    smsReminders: true,
    reminderTiming: "2",
  });

  const handleConnectSquare = async () => {
    const result = await connnectSquare(
      window.location.origin,
      window.location.origin,
    );

    if (result && result.success) {
      window.location.assign(result.data);
    }
  };
  const stripeIsConnected =
    integrations.stripeConnected && stripeStatus?.connected === true;
  const stripeNeedsOnboarding =
    integrations.stripeConnected && stripeStatus?.connected === false;
  const stripeStatusText = !integrations.stripeConnected
    ? t("integrations.payments.status.notConnected")
    : stripeIsConnected
      ? t("integrations.payments.status.connected")
      : stripeNeedsOnboarding
        ? t("integrations.payments.status.setupIncomplete")
        : t("integrations.payments.status.checking");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline text-foreground">{t("heading")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("description")}
          </p>
        </div>
        <Button
          onClick={handleSaveBusiness}
          disabled={isSaving || isLoading}
          className="btn-gradient"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          {t("saveChanges")}
        </Button>
      </div>

      <Tabs defaultValue="business" className="space-y-6">
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="business" className="flex items-center gap-2">
            <Building2 className="w-4 h-4" />
            {t("tabs.business")}
          </TabsTrigger>
          <TabsTrigger value="integrations" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {t("tabs.integrations")}
          </TabsTrigger>
          {/* <TabsTrigger
            value="notifications"
            className="flex items-center gap-2"
          >
            <Phone className="w-4 h-4" />
            Notifications
          </TabsTrigger> */}
          <TabsTrigger
            value="knowledge-base"
            className="flex items-center gap-2"
          >
            <HelpCircle className="w-4 h-4" />
            {t("tabs.knowledgeBase")}
          </TabsTrigger>
        </TabsList>

        {/* Business Info Tab */}
        <TabsContent value="business" className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>{t("business.title")}</CardTitle>
                <CardDescription>
                  {t("business.description")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label
                      htmlFor="businessName"
                      className="flex items-center gap-2"
                    >
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      {t("business.fields.name")}
                    </Label>
                    <Input
                      id="businessName"
                      value={businessInfo.name}
                      onChange={(e) =>
                        setBusinessInfo({
                          ...businessInfo,
                          name: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      {t("business.fields.email")}
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={businessInfo.email}
                      onChange={(e) =>
                        setBusinessInfo({
                          ...businessInfo,
                          email: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      {t("business.fields.phone")}
                    </Label>
                    <Input
                      id="phone"
                      value={businessInfo.phone}
                      onChange={(e) =>
                        setBusinessInfo({
                          ...businessInfo,
                          phone: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="business_type"
                      className="flex items-center gap-2"
                    >
                      <Briefcase className="w-4 h-4 text-muted-foreground" />
                      {t("business.fields.type")}
                    </Label>
                    <Select
                      value={businessInfo.business_type}
                      onValueChange={(value) =>
                        setBusinessInfo({
                          ...businessInfo,
                          business_type: value,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={t("business.fields.selectType")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Barbershop">
                          {t("business.types.Barbershop")}
                        </SelectItem>
                        <SelectItem value="Salon">
                          {t("business.types.Salon")}
                        </SelectItem>
                        <SelectItem value="Spa">
                          {t("business.types.Spa")}
                        </SelectItem>
                        <SelectItem value="Massage Therapy">
                          {t("business.types.Massage Therapy")}
                        </SelectItem>
                        <SelectItem value="Nail Salon">
                          {t("business.types.Nail Salon")}
                        </SelectItem>
                        <SelectItem value="Tattoo Studio">
                          {t("business.types.Tattoo Studio")}
                        </SelectItem>
                        <SelectItem value="Fitness Studio">
                          {t("business.types.Fitness Studio")}
                        </SelectItem>
                        <SelectItem value="Yoga Studio">
                          {t("business.types.Yoga Studio")}
                        </SelectItem>
                        <SelectItem value="Dental Clinic">
                          {t("business.types.Dental Clinic")}
                        </SelectItem>
                        <SelectItem value="Law Firm">
                          {t("business.types.Law Firm")}
                        </SelectItem>
                        <SelectItem value="Consulting">
                          {t("business.types.Consulting")}
                        </SelectItem>
                        <SelectItem value="Other">
                          {t("business.types.Other")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2 w-full">
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    {t("business.fields.registeredPhone")}{" "}
                    {t("business.fields.registeredPhoneNote")}
                  </Label>
                  <Input
                    id="phone"
                    value={businessInfo.twilioMobileNumber}
                    disabled={true}
                  />
                </div>

                {/* Address Fields */}
                <div className="space-y-4">
                  <Label className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    {t("business.fields.address")}
                  </Label>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="street">{t("business.fields.street")}</Label>
                      <Input
                        id="street"
                        value={businessInfo.address.street}
                        onChange={(e) =>
                          setBusinessInfo({
                            ...businessInfo,
                            address: {
                              ...businessInfo.address,
                              street: e.target.value,
                            },
                          })
                        }
                        placeholder={t("business.placeholders.street")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="city">{t("business.fields.city")}</Label>
                      <Input
                        id="city"
                        value={businessInfo.address.city}
                        onChange={(e) =>
                          setBusinessInfo({
                            ...businessInfo,
                            address: {
                              ...businessInfo.address,
                              city: e.target.value,
                            },
                          })
                        }
                        placeholder={t("business.placeholders.city")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state">{t("business.fields.state")}</Label>
                      <Input
                        id="state"
                        value={businessInfo.address.state}
                        onChange={(e) =>
                          setBusinessInfo({
                            ...businessInfo,
                            address: {
                              ...businessInfo.address,
                              state: e.target.value,
                            },
                          })
                        }
                        placeholder={t("business.placeholders.state")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="zip">{t("business.fields.zip")}</Label>
                      <Input
                        id="zip"
                        value={businessInfo.address.zip}
                        onChange={(e) =>
                          setBusinessInfo({
                            ...businessInfo,
                            address: {
                              ...businessInfo.address,
                              zip: e.target.value,
                            },
                          })
                        }
                        placeholder={t("business.placeholders.zip")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="country">{t("business.fields.country")}</Label>
                      <Input
                        id="country"
                        value={businessInfo.address.country}
                        onChange={(e) =>
                          setBusinessInfo({
                            ...businessInfo,
                            address: {
                              ...businessInfo.address,
                              country: e.target.value,
                            },
                          })
                        }
                        placeholder={t("business.placeholders.country")}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">
                    {t("business.fields.businessDescription")}
                  </Label>
                  <Textarea
                    id="description"
                    value={businessInfo.description}
                    onChange={(e) =>
                      setBusinessInfo({
                        ...businessInfo,
                        description: e.target.value,
                      })
                    }
                    placeholder={t("business.placeholders.description")}
                    className="min-h-[100px]"
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("business.fields.businessDescriptionNote")}
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* Integrations Tab */}
        <TabsContent value="integrations" className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Calendar Provider */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  {t("integrations.calendar.title")}
                </CardTitle>
                <CardDescription>
                  {t("integrations.calendar.description")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4">
                  {[
                    {
                      id: "square",
                      name: t("integrations.calendar.square.name"),
                      description:
                        t("integrations.calendar.square.description"),
                      icon: (
                        <Image
                          src="/square.png"
                          alt="Square"
                          width={28}
                          height={28}
                        />
                      ),
                      requiresOAuth: true,
                    },
                    {
                      id: "native",
                      name: t("integrations.calendar.native.name"),
                      description:
                        t("integrations.calendar.native.description"),
                      icon: "📅",
                    },
                  ].map((provider) => (
                    <div
                      key={provider.id}
                      onClick={() =>
                        setIntegrations({
                          ...integrations,
                          calendarProvider: provider.id,
                        })
                      }
                      className={`relative flex items-center gap-4 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        integrations.calendarProvider === provider.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="text-2xl w-10 h-10 flex items-center justify-center bg-white rounded-full">
                        {provider.icon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{provider.name}</span>
                          {provider.recommended && (
                            <Badge variant="secondary" className="text-xs">
                              {t("integrations.calendar.recommended")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {provider.description}
                        </p>
                      </div>
                      {integrations.calendarProvider === provider.id && (
                        <CheckCircle2 className="w-5 h-5 text-primary" />
                      )}
                      {provider.requiresOAuth &&
                        integrations.calendarProvider === provider.id &&
                        !integrations.squareConnected && (
                          <Button
                            onClick={handleConnectSquare}
                            size="sm"
                            variant="outline"
                            className="ml-2"
                          >
                            <ExternalLink className="w-4 h-4 mr-2" />
                            {t("integrations.calendar.square.connect")}
                          </Button>
                        )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Stripe Integration */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-primary" />
                  {t("integrations.payments.title")}
                </CardTitle>
                <CardDescription>
                  {t("integrations.payments.description")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-[#635BFF] flex items-center justify-center text-white font-bold">
                      S
                    </div>
                    <div>
                      <p className="font-medium">Stripe</p>
                      <p className="text-sm text-muted-foreground">
                        {stripeStatusText}
                      </p>
                    </div>
                  </div>
                  {integrations.stripeConnected ? (
                    <div className="flex items-center gap-2">
                      {stripeIsConnected && (
                        <Badge className="bg-success/10 text-success border-success/20">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          {t("integrations.payments.status.connected")}
                        </Badge>
                      )}
                      {stripeNeedsOnboarding && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            window.open(
                              stripeStatus?.onboardingUrl || "",
                              "_blank",
                            )
                          }
                        >
                          {t("integrations.payments.actions.manage")}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <Button className="btn-gradient">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      {t("integrations.payments.actions.connect")}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>{t("notifications.title")}</CardTitle>
                <CardDescription>
                  {t("notifications.description")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t("notifications.email.title")}</Label>
                    <p className="text-sm text-muted-foreground">
                      {t("notifications.email.description")}
                    </p>
                  </div>
                  <Switch
                    checked={notifications.emailNotifications}
                    onCheckedChange={(checked) =>
                      setNotifications({
                        ...notifications,
                        emailNotifications: checked,
                      })
                    }
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t("notifications.sms.title")}</Label>
                    <p className="text-sm text-muted-foreground">
                      {t("notifications.sms.description")}
                    </p>
                  </div>
                  <Switch
                    checked={notifications.smsReminders}
                    onCheckedChange={(checked) =>
                      setNotifications({
                        ...notifications,
                        smsReminders: checked,
                      })
                    }
                  />
                </div>

                {notifications.smsReminders && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="ml-0 space-y-2"
                  >
                    <Label>{t("notifications.timing.title")}</Label>
                    <Select
                      value={notifications.reminderTiming}
                      onValueChange={(value) =>
                        setNotifications({
                          ...notifications,
                          reminderTiming: value,
                        })
                      }
                    >
                      <SelectTrigger className="w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">
                          {t("notifications.timing.options.oneHour")}
                        </SelectItem>
                        <SelectItem value="2">
                          {t("notifications.timing.options.twoHours")}
                        </SelectItem>
                        <SelectItem value="24">
                          {t("notifications.timing.options.oneDay")}
                        </SelectItem>
                        <SelectItem value="48">
                          {t("notifications.timing.options.twoDays")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* Knowledge Base Tab */}
        <TabsContent value="knowledge-base" className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardContent className="pt-6">
                <KnowledgeBaseSection initialData={initialKnowledgeBaseItems} />
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
