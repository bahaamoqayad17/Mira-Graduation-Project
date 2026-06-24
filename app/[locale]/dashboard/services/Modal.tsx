"use client";

import { Plus, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ApiServiceCategory } from "@/types/service";

interface FormData {
  category: string;
  name: string;
  description: string;
  durationMins: number;
  price: number;
  bufferBeforeMins: number;
  bufferAfterMins: number;
  isActive: boolean;
}

interface ServiceModalProps {
  isDialogOpen: boolean;
  setIsDialogOpen: (open: boolean) => void;
  editingService: { _id: string } | null;
  formData: FormData;
  setFormData: (data: FormData | ((prev: FormData) => FormData)) => void;
  handleSave: () => void;
  handleAddNew: () => void;
  isLoading?: boolean;
  error?: string | null;
  categories: ApiServiceCategory[];
}

export default function ServiceModal({
  isDialogOpen,
  setIsDialogOpen,
  editingService,
  formData,
  setFormData,
  handleSave,
  handleAddNew,
  isLoading = false,
  error,
  categories,
}: ServiceModalProps) {
  const t = useTranslations("ServiceModal");
  const hasCategories = categories.length > 0;

  return (
    <>
      <Button
        onClick={handleAddNew}
        className="bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
      >
        <Plus size={18} className="mr-2" />
        {t("actions.addService")}
      </Button>
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingService ? t("title.edit") : t("title.add")}
            </DialogTitle>
          </DialogHeader>
          {error && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t("fields.name")}</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder={t("placeholders.name")}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">{t("fields.category")}</Label>
              <Select
                value={formData.category}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    category: value,
                  })
                }
                disabled={isLoading}
              >
                <SelectTrigger id="category">
                  <SelectValue
                    placeholder={
                      hasCategories
                        ? t("placeholders.category")
                        : t("placeholders.noCategory")
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category._id} value={category._id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t("fields.description")}</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder={t("placeholders.description")}
                disabled={isLoading}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">{t("fields.duration")}</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.durationMins}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      durationMins: parseInt(e.target.value) || 0,
                    })
                  }
                  disabled={isLoading}
                  min="1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">{t("fields.price")}</Label>
                <Input
                  id="price"
                  type="number"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      price: parseFloat(e.target.value) || 0,
                    })
                  }
                  step="0.01"
                  disabled={isLoading}
                  min="0"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bufferBefore">{t("fields.bufferBefore")}</Label>
                <Input
                  id="bufferBefore"
                  type="number"
                  value={formData.bufferBeforeMins}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      bufferBeforeMins: parseInt(e.target.value) || 0,
                    })
                  }
                  disabled={isLoading}
                  min="0"
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bufferAfter">{t("fields.bufferAfter")}</Label>
                <Input
                  id="bufferAfter"
                  type="number"
                  value={formData.bufferAfterMins}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      bufferAfterMins: parseInt(e.target.value) || 0,
                    })
                  }
                  disabled={isLoading}
                  min="0"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <div className="space-y-0.5">
                <Label htmlFor="isActive" className="text-base">
                  {t("fields.activeStatus")}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {t("activeDescription")}
                </p>
              </div>
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) =>
                  setFormData({
                    ...formData,
                    isActive: checked,
                  })
                }
                disabled={isLoading}
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={isLoading}
              >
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
                    {editingService ? t("actions.saving") : t("actions.creating")}
                  </>
                ) : editingService ? (
                  t("actions.saveChanges")
                ) : (
                  t("actions.addService")
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
