"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Building2, Calendar, Save, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardDescription,
  CardContent,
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
import { Separator } from "@/components/ui/separator";
import BusinessSettingsTab from "./BusinessSettingsTab";
import IntegrationsSettingsTab from "./IntegrationsSettingsTab";
import KnowledgeBaseSection from "./KnowledgeBaseSection";
import {
  mapCalendarProviderToAPI,
  mapCalendarProviderToUI,
  type SettingsBusinessInfo,
  type SettingsIntegrations,
} from "./shared";
import { ApiKnowledgeBaseItem } from "@/types/knowledge-base";
import { ApiBusiness, BusinessFormData } from "@/types/business";
import { getBusiness, updateBusiness } from "@/actions/business-actions";
import { useEffect } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { getStripeStatus } from "@/actions/auth-actions";

interface SettingsClientProps {
  initialKnowledgeBaseItems?: ApiKnowledgeBaseItem[];
  initialBusinessData?: ApiBusiness | null;
  allowMutations?: boolean;
  showKnowledgeBase?: boolean;
}

export default function SettingsClient({
  initialKnowledgeBaseItems = [],
  initialBusinessData,
  allowMutations = true,
  showKnowledgeBase = true,
}: SettingsClientProps) {
  const t = useTranslations("DashboardSettings");
  const [businessInfo, setBusinessInfo] = useState<SettingsBusinessInfo>({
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

  const [integrations, setIntegrations] = useState<SettingsIntegrations>({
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
    if (!allowMutations) {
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
  }, [allowMutations, integrations.stripeConnected]);

  const handleSaveBusiness = async () => {
    if (!allowMutations) {
      toast.info("Demo mode: business changes stay read-only.");
      return;
    }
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
          <p className="text-muted-foreground mt-1">{t("description")}</p>
        </div>
        <Button
          onClick={handleSaveBusiness}
          disabled={!allowMutations || isSaving || isLoading}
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
          {showKnowledgeBase ? (
            <TabsTrigger
              value="knowledge-base"
              className="flex items-center gap-2"
            >
              <HelpCircle className="w-4 h-4" />
              {t("tabs.knowledgeBase")}
            </TabsTrigger>
          ) : null}
        </TabsList>

        {/* Business Info Tab */}
        <TabsContent value="business" className="space-y-6">
          <BusinessSettingsTab
            businessInfo={businessInfo}
            setBusinessInfo={setBusinessInfo}
            allowMutations={allowMutations}
          />
        </TabsContent>

        {/* Integrations Tab */}
        <TabsContent value="integrations" className="space-y-6">
          <IntegrationsSettingsTab
            integrations={integrations}
            setIntegrations={setIntegrations}
            allowMutations={allowMutations}
            stripeStatusText={stripeStatusText}
            stripeIsConnected={stripeIsConnected}
            stripeNeedsOnboarding={stripeNeedsOnboarding}
            stripeOnboardingUrl={stripeStatus?.onboardingUrl}
          />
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
        {showKnowledgeBase ? (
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
        ) : null}
      </Tabs>
    </div>
  );
}

