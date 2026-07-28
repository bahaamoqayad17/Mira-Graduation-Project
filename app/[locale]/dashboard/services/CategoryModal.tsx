"use client";

import { Loader2, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CategoryFormData {
  name: string;
  description: string;
}

interface CategoryModalProps {
  isDialogOpen: boolean;
  setIsDialogOpen: (open: boolean) => void;
  formData: CategoryFormData;
  setFormData: (
    data: CategoryFormData | ((prev: CategoryFormData) => CategoryFormData),
  ) => void;
  handleSave: () => void;
  handleAddNew: () => void;
  editingCategoryName?: string | null;
  isLoading?: boolean;
  error?: string | null;
}

export default function CategoryModal({
  isDialogOpen,
  setIsDialogOpen,
  formData,
  setFormData,
  handleSave,
  handleAddNew,
  editingCategoryName,
  isLoading = false,
  error,
}: CategoryModalProps) {
  const t = useTranslations("CategoryModal");
  const isEditing = Boolean(editingCategoryName);

  return (
    <>
      <Button onClick={handleAddNew} variant="outline" className="gap-2">
        <Plus size={16} />
        {t("actions.addCategory")}
      </Button>
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isEditing
                ? t("title.edit", { name: editingCategoryName ?? "" })
                : t("title.add")}
            </DialogTitle>
          </DialogHeader>
          {error && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="category-name">{t("fields.name")}</Label>
              <Input
                id="category-name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder={t("placeholders.name")}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category-description">{t("fields.description")}</Label>
              <Input
                id="category-description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder={t("placeholders.description")}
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
                    {isEditing ? t("actions.saving") : t("actions.creating")}
                  </>
                ) : (
                  isEditing ? t("actions.saveChanges") : t("actions.createCategory")
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
