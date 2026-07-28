"use client";

import { useState, useEffect } from "react";
import { Phone, Mail, Calendar, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getCustomerById, updateCustomer } from "@/actions/customer-actions";
import { ApiCustomer } from "@/types/customer";

interface CustomerDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerId: string | null;
  customer?: ApiCustomer | null;
  onSaveNotes?: (customerId: string, notes: string) => Promise<ApiCustomer | void>;
}

type CustomerWithNotes = ApiCustomer & {
  notes?: string;
};

type CustomerBooking = {
  service?: {
    name?: string;
  };
  date?: string;
  amount?: number;
};

const formatDate = (dateStr: string, locale: string) => {
  return new Date(dateStr).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function CustomerDetailModal({
  isOpen,
  onClose,
  customerId,
  customer: providedCustomer = null,
  onSaveNotes,
}: CustomerDetailModalProps) {
  const t = useTranslations("CustomerDetailModal");
  const locale = useLocale();
  const [customer, setCustomer] = useState<CustomerWithNotes | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);

  // Fetch customer data when modal opens
  useEffect(() => {
    if (providedCustomer) {
      setCustomer(providedCustomer);
      setNotesValue((providedCustomer as CustomerWithNotes).notes || "");
      setIsLoading(false);
      return;
    }

    if (isOpen && customerId) {
      setIsLoading(true);
      getCustomerById(customerId)
        .then((result) => {
          if (result.success && result.data) {
            setCustomer(result.data);
            // Notes might not be in the API response, handle gracefully
            setNotesValue((result.data as CustomerWithNotes).notes || "");
          }
        })
        .catch((err) => {
          console.error("Failed to fetch customer:", err);
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else if (!isOpen) {
      setCustomer(null);
      setEditingNotes(false);
      setNotesValue("");
    }
  }, [isOpen, customerId, providedCustomer]);

  const handleSaveNotes = async () => {
    if (!customer || !customerId) return;

    setIsSavingNotes(true);
    try {
      // Note: If notes field is not supported by API, this will fail gracefully
      const result = onSaveNotes
        ? await onSaveNotes(customerId, notesValue)
        : await updateCustomer(customerId, {
            notes: notesValue,
          } as Partial<ApiCustomer>);

      if (result && typeof result === "object" && "error" in result) {
        console.error("Failed to save notes:", result.error);
        return;
      }

      if (result && typeof result === "object" && "data" in result && result.data) {
        setCustomer(result.data);
      } else if (result && typeof result === "object" && "_id" in result) {
        setCustomer(result as CustomerWithNotes);
      } else {
        setCustomer((current) =>
          current ? { ...current, notes: notesValue } : current,
        );
      }
      setEditingNotes(false);
    } catch (err) {
      console.error("Failed to save notes:", err);
    } finally {
      setIsSavingNotes(false);
    }
  };

  if (!customer && !isLoading) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : customer ? (
          <>
            <DialogHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-lg text-foreground">
                    {customer.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <DialogTitle className="text-xl flex items-center gap-2">
                      {customer.name}
                      {customer.vip && (
                        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs">
                          {t("vip")}
                        </span>
                      )}
                    </DialogTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {t("customerSince", {
                        date: customer.createdAt
                          ? formatDate(customer.createdAt, locale)
                          : t("notAvailable"),
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-6 pt-4">
              {/* Contact Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                  <Phone size={18} className="text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{t("contact.phone")}</p>
                    <p className="text-sm text-foreground truncate">
                      {customer.mobile_number}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                  <Mail size={18} className="text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{t("contact.email")}</p>
                    <p className="text-sm text-foreground truncate">
                      {customer.email}
                    </p>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                <div className="p-3 sm:p-4 rounded-lg bg-secondary/30 text-center">
                  <p className="text-xl sm:text-2xl font-medium text-foreground">
                    {customer.totalVisits || 0}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("stats.totalVisits")}</p>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-secondary/30 text-center">
                  <p className="text-xl sm:text-2xl font-medium text-foreground">
                    {formatCurrency(customer.totalAmountSpent || 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("stats.totalSpent")}</p>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-secondary/30 text-center">
                  <p className="text-xl sm:text-2xl font-medium text-foreground">
                    {formatCurrency(
                      customer.totalVisits && customer.totalVisits > 0
                        ? Math.round(
                            (customer.totalAmountSpent || 0) /
                              customer.totalVisits,
                          )
                        : 0,
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("stats.avgPerVisit")}</p>
                </div>
              </div>

              {/* Preferences */}
              {customer.preferences && customer.preferences.length > 0 && (
                <div>
                  <h4 className="font-medium text-foreground mb-3">
                    {t("sections.preferences")}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {customer.preferences.map((pref, index) => (
                      <span
                        key={index}
                        className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm"
                      >
                        {pref}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              {customer.tags && customer.tags.length > 0 && (
                <div>
                  <h4 className="font-medium text-foreground mb-3">{t("sections.tags")}</h4>
                  <div className="flex flex-wrap gap-2">
                    {customer.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-3 py-1.5 rounded-full bg-secondary text-foreground text-sm"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Hospitality Notes */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-foreground">
                    {t("sections.hospitalityNotes")}
                  </h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingNotes(!editingNotes)}
                  >
                    {editingNotes ? t("actions.cancel") : t("actions.edit")}
                  </Button>
                </div>
                {editingNotes ? (
                  <div className="space-y-3">
                    <Textarea
                      value={notesValue}
                      onChange={(e) => setNotesValue(e.target.value)}
                      rows={4}
                      placeholder={t("notesPlaceholder")}
                      disabled={isSavingNotes}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={handleSaveNotes}
                        disabled={isSavingNotes}
                      >
                        {isSavingNotes ? (
                          <>
                            <Loader2 size={14} className="mr-2 animate-spin" />
                            {t("actions.saving")}
                          </>
                        ) : (
                          t("actions.saveNotes")
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingNotes(false);
                          setNotesValue((customer as CustomerWithNotes).notes || "");
                        }}
                        disabled={isSavingNotes}
                      >
                        {t("actions.cancel")}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground p-3 rounded-lg bg-secondary/30">
                    {(customer as CustomerWithNotes).notes || t("noNotes")}
                  </p>
                )}
              </div>

              {/* Bookings/Visit History */}
              {customer.bookings && customer.bookings.length > 0 && (
                <div>
                  <h4 className="font-medium text-foreground mb-3">
                    {t("sections.recentBookings")}
                  </h4>
                  <div className="space-y-2">
                    {(customer.bookings as CustomerBooking[])
                      .slice(0, 5)
                      .map((booking: CustomerBooking, index: number) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 rounded-lg bg-secondary/30"
                        >
                          <div className="flex items-center gap-3">
                            <Calendar
                              size={16}
                              className="text-muted-foreground"
                            />
                            <div>
                              <p className="text-sm text-foreground">
                                {booking.service?.name || t("fallbackService")}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {booking.date
                                  ? formatDate(booking.date, locale)
                                  : t("notAvailable")}
                              </p>
                            </div>
                          </div>
                          <span className="text-sm font-medium text-foreground">
                            {formatCurrency(booking.amount || 0)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
