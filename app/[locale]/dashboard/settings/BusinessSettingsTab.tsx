"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Briefcase, Building2, Mail, MapPin, Phone } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { SettingsBusinessInfo } from "./shared";

export default function BusinessSettingsTab({
  businessInfo,
  setBusinessInfo,
  allowMutations,
}: {
  businessInfo: SettingsBusinessInfo;
  setBusinessInfo: React.Dispatch<React.SetStateAction<SettingsBusinessInfo>>;
  allowMutations: boolean;
}) {
  const t = useTranslations("DashboardSettings");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card>
        <CardHeader>
          <CardTitle>{t("business.title")}</CardTitle>
          <CardDescription>{t("business.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label
                htmlFor="businessName"
                className="flex items-center gap-2"
              >
                <Building2 className="h-4 w-4 text-muted-foreground" />
                {t("business.fields.name")}
              </Label>
              <Input
                id="businessName"
                value={businessInfo.name}
                disabled={!allowMutations}
                onChange={(e) =>
                  setBusinessInfo((current) => ({
                    ...current,
                    name: e.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                {t("business.fields.email")}
              </Label>
              <Input
                id="email"
                type="email"
                value={businessInfo.email}
                disabled={!allowMutations}
                onChange={(e) =>
                  setBusinessInfo((current) => ({
                    ...current,
                    email: e.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                {t("business.fields.phone")}
              </Label>
              <Input
                id="phone"
                value={businessInfo.phone}
                disabled={!allowMutations}
                onChange={(e) =>
                  setBusinessInfo((current) => ({
                    ...current,
                    phone: e.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="business_type"
                className="flex items-center gap-2"
              >
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                {t("business.fields.type")}
              </Label>
              <Select
                value={businessInfo.business_type}
                disabled={!allowMutations}
                onValueChange={(value) =>
                  setBusinessInfo((current) => ({
                    ...current,
                    business_type: value,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("business.fields.selectType")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Barbershop">{t("business.types.Barbershop")}</SelectItem>
                  <SelectItem value="Salon">{t("business.types.Salon")}</SelectItem>
                  <SelectItem value="Spa">{t("business.types.Spa")}</SelectItem>
                  <SelectItem value="Massage Therapy">{t("business.types.Massage Therapy")}</SelectItem>
                  <SelectItem value="Nail Salon">{t("business.types.Nail Salon")}</SelectItem>
                  <SelectItem value="Tattoo Studio">{t("business.types.Tattoo Studio")}</SelectItem>
                  <SelectItem value="Fitness Studio">{t("business.types.Fitness Studio")}</SelectItem>
                  <SelectItem value="Yoga Studio">{t("business.types.Yoga Studio")}</SelectItem>
                  <SelectItem value="Dental Clinic">{t("business.types.Dental Clinic")}</SelectItem>
                  <SelectItem value="Law Firm">{t("business.types.Law Firm")}</SelectItem>
                  <SelectItem value="Consulting">{t("business.types.Consulting")}</SelectItem>
                  <SelectItem value="Other">{t("business.types.Other")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="w-full space-y-2">
            <Label htmlFor="registeredPhone" className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              {t("business.fields.registeredPhone")}{" "}
              {t("business.fields.registeredPhoneNote")}
            </Label>
            <Input
              id="registeredPhone"
              value={businessInfo.twilioMobileNumber}
              disabled
            />
          </div>

          <div className="space-y-4">
            <Label className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              {t("business.fields.address")}
            </Label>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="street">{t("business.fields.street")}</Label>
                <Input
                  id="street"
                  value={businessInfo.address.street}
                  disabled={!allowMutations}
                  onChange={(e) =>
                    setBusinessInfo((current) => ({
                      ...current,
                      address: {
                        ...current.address,
                        street: e.target.value,
                      },
                    }))
                  }
                  placeholder={t("business.placeholders.street")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">{t("business.fields.city")}</Label>
                <Input
                  id="city"
                  value={businessInfo.address.city}
                  disabled={!allowMutations}
                  onChange={(e) =>
                    setBusinessInfo((current) => ({
                      ...current,
                      address: {
                        ...current.address,
                        city: e.target.value,
                      },
                    }))
                  }
                  placeholder={t("business.placeholders.city")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">{t("business.fields.state")}</Label>
                <Input
                  id="state"
                  value={businessInfo.address.state}
                  disabled={!allowMutations}
                  onChange={(e) =>
                    setBusinessInfo((current) => ({
                      ...current,
                      address: {
                        ...current.address,
                        state: e.target.value,
                      },
                    }))
                  }
                  placeholder={t("business.placeholders.state")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zip">{t("business.fields.zip")}</Label>
                <Input
                  id="zip"
                  value={businessInfo.address.zip}
                  disabled={!allowMutations}
                  onChange={(e) =>
                    setBusinessInfo((current) => ({
                      ...current,
                      address: {
                        ...current.address,
                        zip: e.target.value,
                      },
                    }))
                  }
                  placeholder={t("business.placeholders.zip")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">{t("business.fields.country")}</Label>
                <Input
                  id="country"
                  value={businessInfo.address.country}
                  disabled={!allowMutations}
                  onChange={(e) =>
                    setBusinessInfo((current) => ({
                      ...current,
                      address: {
                        ...current.address,
                        country: e.target.value,
                      },
                    }))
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
              disabled={!allowMutations}
              onChange={(e) =>
                setBusinessInfo((current) => ({
                  ...current,
                  description: e.target.value,
                }))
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
  );
}
