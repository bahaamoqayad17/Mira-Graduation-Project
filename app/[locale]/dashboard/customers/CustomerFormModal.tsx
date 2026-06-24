"use client";

import { Plus, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { ApiCustomer } from "@/types/customer";

interface FormData {
  name: string;
  mobile_number: string;
  email: string;
  vip: boolean;
}

interface CustomerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCustomer: ApiCustomer | null;
  formData: FormData;
  setFormData: (data: FormData | ((prev: FormData) => FormData)) => void;
  handleSave: () => void;
  handleAddNew: () => void;
  isLoading?: boolean;
  error?: string | null;
}

export default function CustomerFormModal({
  isOpen,
  onClose,
  editingCustomer,
  formData,
  setFormData,
  handleSave,
  handleAddNew,
  isLoading = false,
  error,
}: CustomerFormModalProps) {
  const t = useTranslations("CustomerFormModal");

  return (
    <>
      <Button
        onClick={handleAddNew}
        className="bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
      >
        <Plus size={18} className="mr-2" />
        {t("actions.addCustomer")}
      </Button>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCustomer ? t("title.edit") : t("title.add")}
            </DialogTitle>
          </DialogHeader>
          {error && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t("fields.fullName")}</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder={t("placeholders.fullName")}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mobile_number">{t("fields.mobileNumber")}</Label>
              <Input
                id="mobile_number"
                type="tel"
                value={formData.mobile_number}
                onChange={(e) =>
                  setFormData({ ...formData, mobile_number: e.target.value })
                }
                placeholder={t("placeholders.mobileNumber")}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t("fields.email")}</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder={t("placeholders.email")}
                disabled={isLoading}
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              <div className="space-y-0.5">
                <Label htmlFor="vip" className="text-base">
                  {t("fields.vipCustomer")}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {t("vipDescription")}
                </p>
              </div>
              <Switch
                id="vip"
                checked={formData.vip}
                onCheckedChange={(checked) =>
                  setFormData({
                    ...formData,
                    vip: checked,
                  })
                }
                disabled={isLoading}
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={onClose} disabled={isLoading}>
                {t("actions.cancel")}
              </Button>
              <Button
                onClick={handleSave}
                disabled={isLoading}
                className="bg-gradient-to-r from-primary to-accent disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="mr-2 animate-spin" />
                    {editingCustomer ? t("actions.saving") : t("actions.creating")}
                  </>
                ) : editingCustomer ? (
                  t("actions.saveChanges")
                ) : (
                  t("actions.addCustomer")
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
