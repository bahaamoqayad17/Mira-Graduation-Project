"use client";

import { useState, useEffect } from "react";
import { CalendarIcon, Clock, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  createBooking,
  getAvailableSlots,
  getProviders,
} from "@/actions/booking-actions";
import { getCustomers } from "@/actions/customer-actions";
import { getServices } from "@/actions/service-actions";
import { ApiCustomer } from "@/types/customer";
import { ApiService } from "@/types/service";
import { ApiProvider, ApiAvailabilityResponse } from "@/types/booking";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { format, type Locale } from "date-fns";
import { enUS, es, arSA } from "date-fns/locale";

const dateLocales: Record<string, Locale> = {
  en: enUS,
  es,
  ar: arSA,
};

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function BookingModal({
  isOpen,
  onClose,
  onSuccess,
}: BookingModalProps) {
  const t = useTranslations("BookingModal");
  const locale = useLocale();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [customers, setCustomers] = useState<ApiCustomer[]>([]);
  const [services, setServices] = useState<ApiService[]>([]);
  const [providers, setProviders] = useState<ApiProvider[]>([]);
  const [availabilityData, setAvailabilityData] =
    useState<ApiAvailabilityResponse | null>(null);

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date(format(new Date(), "yyyy-MM-dd")),
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    customerId: "",
    providerId: undefined as string | undefined,
    date: format(new Date(), "yyyy-MM-dd"),
    time: "", // startTime in HH:MM format
    notes: "",
  });

  // Fetch customers and services on mount
  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [customersResult, servicesResult] = await Promise.all([
        getCustomers(),
        getServices(),
      ]);

      if (customersResult.success && customersResult.data) {
        setCustomers(customersResult.data);
      }
      if (servicesResult.success && servicesResult.data) {
        setServices(servicesResult.data);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error(t("errors.loadData"));
    } finally {
      setIsLoading(false);
    }
  };

  // Update formData.date when selectedDate changes
  useEffect(() => {
    if (selectedDate) {
      const dateString = selectedDate.toISOString().split("T")[0];
      setFormData((prev) => ({ ...prev, date: dateString, time: "" }));
      fetchProvidersForDate(dateString);
    } else {
      setFormData((prev) => ({ ...prev, date: "", time: "" }));
      setProviders([]);
    }
  }, [selectedDate]);

  const fetchProvidersForDate = async (date: string, serviceId?: string) => {
    try {
      const result = await getProviders(date, serviceId);
      if (result.success && result.data) {
        setProviders(result.data.providers || []);
      }
    } catch (error) {
      console.error("Error fetching providers:", error);
    }
  };

  useEffect(() => {
    if (formData.date && selectedServiceIds.length > 0) {
      fetchAvailableSlots();
    } else {
      setAvailabilityData(null);
    }
  }, [formData.date, selectedServiceIds, formData.providerId]);

  const fetchAvailableSlots = async () => {
    if (!formData.date || selectedServiceIds.length === 0) return;

    setIsLoadingSlots(true);
    setError(null);
    try {
      const result = await getAvailableSlots(
        formData.date,
        selectedServiceIds.length === 1 ? selectedServiceIds[0] : undefined,
        selectedServiceIds.length > 1 ? selectedServiceIds : undefined,
        formData.providerId && formData.providerId !== "any"
          ? formData.providerId
          : undefined,
      );

      if (result.error) {
        setError(result.error);
        setAvailabilityData(null);
      } else if (result.data) {
        setAvailabilityData(result.data);
        if (selectedServiceIds.length === 1) {
          fetchProvidersForDate(formData.date, selectedServiceIds[0]);
        }
      }
    } catch (error) {
      console.error("Error fetching available slots:", error);
      setError(t("errors.availableSlots"));
      setAvailabilityData(null);
    } finally {
      setIsLoadingSlots(false);
    }
  };

  const handleServiceToggle = (serviceId: string) => {
    setSelectedServiceIds((prev) => {
      if (prev.includes(serviceId)) {
        return prev.filter((id) => id !== serviceId);
      } else {
        if (prev.length >= 2) {
          toast.error(t("errors.maxServices"));
          return prev;
        }
        return [...prev, serviceId];
      }
    });
    setFormData((prev) => ({ ...prev, time: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.customerId ||
      selectedServiceIds.length === 0 ||
      !formData.date ||
      !formData.time
    ) {
      toast.error(t("errors.requiredFields"));
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const result = await createBooking({
        customerId: formData.customerId,
        serviceId:
          selectedServiceIds.length === 1 ? selectedServiceIds[0] : undefined,
        serviceIds:
          selectedServiceIds.length > 1 ? selectedServiceIds : undefined,
        providerId: formData.providerId || undefined,
        date: formData.date,
        time: formData.time,
        notes: formData.notes || undefined,
      });

      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else if (result.data) {
        const bookingData = result.data;
        if (Array.isArray(bookingData)) {
          toast.success(t("success.createdMultiple", { count: bookingData.length }));
        } else {
          toast.success(t("success.createdSingle"));
        }
        onSuccess?.();
        handleClose();
      }
    } catch {
      toast.error(t("errors.createBooking"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setSelectedDate(undefined);
    setSelectedServiceIds([]);
    setFormData({
      customerId: "",
      providerId: undefined,
      date: "",
      time: "",
      notes: "",
    });
    setAvailabilityData(null);
    setError(null);
    onClose();
  };

  const selectedServices = services.filter((s) =>
    selectedServiceIds.includes(s._id),
  );
  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + s.durationMins,
    0,
  );
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);

  const formatDuration = (minutes: number) =>
    t("duration.minutes", { count: minutes });

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(":");
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    return new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t("description")}
          </DialogDescription>
        </DialogHeader>

        {isLoading && (customers.length === 0 || services.length === 0) ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              {t("loading")}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-shrink-0">
                  <Label className="flex gap-2 mb-2">
                    <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                    {t("fields.date")}
                  </Label>
                  <DayPicker
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) =>
                      date && setSelectedDate(new Date(format(date, "yyyy-MM-dd")))
                    }
                    disabled={(date) =>
                      format(date, "yyyy-MM-dd") < format(today, "yyyy-MM-dd")
                    }
                    locale={dateLocales[locale] || enUS}
                    className="rounded-md border border-border p-2"
                  />
                  {selectedDate && (
                    <p className="text-sm text-muted-foreground mt-2">
                      {t("selectedDate", {
                        date: selectedDate.toLocaleDateString(locale, {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        }),
                      })}
                    </p>
                  )}
                </div>

                <div className="flex-1 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="customer">{t("fields.customer")}</Label>
                    <Select
                      value={formData.customerId}
                      onValueChange={(value) =>
                        setFormData({ ...formData, customerId: value })
                      }
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={t("placeholders.customer")} />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer._id} value={customer._id}>
                            {customer.name} {customer.vip ? t("vipSuffix") : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="provider">{t("fields.provider")}</Label>
                    <Select
                      value={formData.providerId || "any"}
                      onValueChange={(value) =>
                        setFormData({
                          ...formData,
                          providerId: value === "any" ? undefined : value,
                          time: "",
                        })
                      }
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={t("placeholders.provider")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">
                          {t("placeholders.provider")}
                        </SelectItem>
                        {providers
                          .filter((p) => p.available !== false)
                          .map((provider) => (
                            <SelectItem key={provider._id} value={provider._id}>
                              {provider.name}
                              {provider.availableSlots !== undefined && (
                                <span className="text-xs text-muted-foreground ml-2">
                                  {t("providerSlots", { count: provider.availableSlots })}
                                </span>
                              )}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>{t("fields.services")}</Label>
                    <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto p-2 border border-border rounded-md">
                      {services
                        .filter((s) => s.isActive)
                        .map((service) => {
                          const isSelected = selectedServiceIds.includes(
                            service._id,
                          );
                          return (
                            <button
                              key={service._id}
                              type="button"
                              onClick={() => handleServiceToggle(service._id)}
                              disabled={isSubmitting}
                              className={`p-3 rounded-md border text-left transition-colors ${
                                isSelected
                                  ? "bg-primary/10 border-primary text-primary"
                                  : "bg-secondary hover:bg-secondary/80 border-border"
                              } disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium">{service.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {formatCurrency(service.price)} • {formatDuration(service.durationMins)}
                                  </p>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                    {selectedServices.length > 0 && (
                      <div className="flex items-center gap-4 text-xs">
                        <p className="text-muted-foreground">
                          {t("totals.total")}{" "}
                          <span className="font-medium text-foreground">
                            {formatCurrency(totalPrice)}
                          </span>
                        </p>
                        <p className="text-muted-foreground">
                          {t("totals.duration")}{" "}
                          <span className="font-medium text-foreground">
                            {formatDuration(totalDuration)}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <Label className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                {t("fields.availableSlots")}
                {isLoadingSlots && (
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                )}
              </Label>

              {formData.date && selectedServiceIds.length > 0 ? (
                <div className="space-y-2">
                  {isLoadingSlots ? (
                    <div className="p-4 text-center text-muted-foreground border border-dashed rounded-md">
                      {t("slots.loading")}
                    </div>
                  ) : !availabilityData || availabilityData.slots.length === 0 ? (
                    <div className="p-4 rounded-md bg-muted/50 text-center text-muted-foreground border">
                      {t("slots.empty", { count: selectedServiceIds.length })}
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-60 overflow-y-auto p-2 border border-border rounded-md">
                        {availabilityData.slots.map((slot, index) => (
                          <button
                            key={`${slot.startTime}-${index}`}
                            type="button"
                            onClick={() =>
                              setFormData({ ...formData, time: slot.startTime })
                            }
                            disabled={!slot.available}
                            className={`px-3 py-2 text-sm rounded-md transition-colors ${
                              formData.time === slot.startTime
                                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                                : slot.available
                                  ? "bg-secondary hover:bg-border/60 text-foreground"
                                  : "bg-muted text-muted-foreground cursor-not-allowed opacity-50"
                            }`}
                          >
                            <div className="text-center">
                              <p className="font-medium">
                                {formatTime(slot.startTime)}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 mt-4">
                        {availabilityData.businessHours && (
                          <p className="text-xs text-muted-foreground">
                            {t("slots.businessHours", {
                              open: formatTime(availabilityData.businessHours.open),
                              close: formatTime(availabilityData.businessHours.close),
                            })}
                          </p>
                        )}
                        {selectedServices.length > 0 && (
                          <p className="text-xs text-muted-foreground text-center font-medium">
                            {t("slots.totalDuration", {
                              duration: formatDuration(totalDuration),
                            })}
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="p-8 rounded-md bg-muted/50 text-center text-muted-foreground border border-dashed">
                  {t("slots.selectServiceAndDate")}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">{t("fields.notes")}</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                placeholder={t("placeholders.notes")}
                className="min-h-[80px]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t">
              <Button
                type="button"
                variant="ghost"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                {t("actions.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || selectedServiceIds.length === 0 || !formData.time}
                className="bg-gradient-to-r from-primary to-accent hover:opacity-90 min-w-[140px]"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Clock className="w-4 h-4 mr-2" />
                )}
                {t("actions.createBooking")}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
