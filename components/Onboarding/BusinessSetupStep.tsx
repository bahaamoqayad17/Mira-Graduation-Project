"use client";

import { motion } from "framer-motion";
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  FileText,
  Briefcase,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StepProps } from "./types";
import PhoneInputWithCountrySelect from "react-phone-number-input";
import { useTranslations } from "next-intl";

export default function BusinessSetupStep({
  formData,
  setFormData,
  isLoading,
  error,
}: StepProps) {
  const t = useTranslations("OnboardingPage.business");
  const businessTypes = t.raw("types") as Array<{
    value: string;
    label: string;
  }>;

  return (
    <motion.div
      key="step1"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      <div>
        <h1 className="text-2xl font-semibold text-foreground mb-2">
          {t("title")}
        </h1>
        <p className="text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      {error && (
        <div
          className="p-4 rounded-md bg-destructive/10 border border-destructive/20"
          role="alert"
        >
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex gap-4">
          {/* Business Name */}
          <div className="space-y-2 w-full">
            <Label htmlFor="name" className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-muted-foreground" />
              {t("name")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              type="text"
              placeholder={t("namePlaceholder")}
              value={formData.name || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  name: e.target.value,
                })
              }
              className="h-11"
              required
            />
          </div>

          {/* Business Email */}
          <div className="space-y-2 w-full">
            <Label htmlFor="email" className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-muted-foreground" />
              {t("email")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              placeholder={t("emailPlaceholder")}
              value={formData.email || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  email: e.target.value,
                })
              }
              className="h-11"
              required
            />
          </div>
        </div>

        {/* Business Phone */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-muted-foreground" />
            {t("phone")} <span className="text-destructive">*</span>
          </Label>
          <PhoneInputWithCountrySelect
            placeholder={t("phonePlaceholder")}
            value={formData.mobile_number}
            onChange={(value) => {
              setFormData({ ...formData, mobile_number: value || "" });
            }}
            disabled={isLoading}
            defaultCountry="US"
            international
            className="lucien-phone-input h-10"
          />
          <p className="text-xs text-muted-foreground">
            {t("phoneHelp")}
          </p>
        </div>

        {/* Business Type */}
        <div className="space-y-2">
          <Label htmlFor="business_type" className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-muted-foreground" />
            {t("type")}
          </Label>
          <select
            id="business_type"
            value={formData.business_type || ""}
            onChange={(e) =>
              setFormData({
                ...formData,
                business_type: e.target.value,
              })
            }
            className="w-full h-11 px-3 rounded-md border border-input bg-background text-foreground"
          >
            <option value="">{t("typePlaceholder")}</option>
            {businessTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        {/* Business Address */}
        <div className="space-y-4">
          <Label className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            {t("address")}
          </Label>
          <div className="space-y-3 pl-6 border-l-2 border-border/50">
            <div className="space-y-2">
              <Label htmlFor="address_street" className="text-sm">
                {t("street")}
              </Label>
              <Input
                id="address_street"
                type="text"
                placeholder={t("streetPlaceholder")}
                value={formData.address?.street || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    address: {
                      ...(formData.address || {}),
                      street: e.target.value,
                    },
                  })
                }
                className="h-10"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="address_city" className="text-sm">
                  {t("city")}
                </Label>
                <Input
                  id="address_city"
                  type="text"
                  placeholder={t("cityPlaceholder")}
                  value={formData.address?.city || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      address: {
                        ...(formData.address || {}),
                        city: e.target.value,
                      },
                    })
                  }
                  className="h-10"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address_state" className="text-sm">
                  {t("state")}
                </Label>
                <Input
                  id="address_state"
                  type="text"
                  placeholder={t("statePlaceholder")}
                  value={formData.address?.state || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      address: {
                        ...(formData.address || {}),
                        state: e.target.value,
                      },
                    })
                  }
                  className="h-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="address_zip" className="text-sm">
                  {t("zip")}
                </Label>
                <Input
                  id="address_zip"
                  type="text"
                  placeholder={t("zipPlaceholder")}
                  value={formData.address?.zip || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      address: {
                        ...(formData.address || {}),
                        zip: e.target.value,
                      },
                    })
                  }
                  className="h-10"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address_country" className="text-sm">
                  {t("country")}
                </Label>
                <Input
                  id="address_country"
                  type="text"
                  placeholder={t("countryPlaceholder")}
                  value={formData.address?.country || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      address: {
                        ...(formData.address || {}),
                        country: e.target.value,
                      },
                    })
                  }
                  className="h-10"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Business Description */}
        <div className="space-y-2">
          <Label htmlFor="description" className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            {t("description")}
          </Label>
          <Textarea
            id="description"
            placeholder={t("descriptionPlaceholder")}
            value={formData.description || ""}
            onChange={(e) =>
              setFormData({
                ...formData,
                description: e.target.value,
              })
            }
            className="min-h-[100px] resize-none"
            rows={4}
          />
          <p className="text-xs text-muted-foreground">
            {t("descriptionHelp")}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
