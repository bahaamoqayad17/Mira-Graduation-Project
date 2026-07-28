"use client";

import { useTranslations } from "next-intl";
import type { ApiService, ApiServiceCategory } from "@/types/service";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type TeamMemberSummary = {
  id: string;
  name: string;
};

type MemberFormState = {
  name: string;
  email: string;
  mobile_number: string;
  role: string;
  status: string;
  isBookableProvider: boolean;
  providerDisplayName: string;
  serviceIds: string[];
  bookingPriority: string;
};

type ServiceGroup = ApiServiceCategory & {
  isSynthetic?: boolean;
  services: ApiService[];
};

interface TeamMemberFormDialogProps {
  open: boolean;
  editingMember: TeamMemberSummary | null;
  isMemberSubmitting: boolean;
  memberForm: MemberFormState;
  roleOptions: Array<{ value: string }>;
  serviceGroups: ServiceGroup[];
  onOpenChange: (open: boolean) => void;
  onUpdateMemberForm: <K extends keyof MemberFormState>(
    field: K,
    value: MemberFormState[K],
  ) => void;
  onToggleServiceSelection: (serviceId: string) => void;
  onToggleCategoryServices: (categoryServices: ApiService[]) => void;
  onSaveMember: () => void;
  getRoleLabel: (role: string) => string;
  formatDuration: (minutes: number) => string;
  formatCurrency: (value: number) => string;
}

export default function TeamMemberFormDialog({
  open,
  editingMember,
  isMemberSubmitting,
  memberForm,
  roleOptions,
  serviceGroups,
  onOpenChange,
  onUpdateMemberForm,
  onToggleServiceSelection,
  onToggleCategoryServices,
  onSaveMember,
  getRoleLabel,
  formatDuration,
  formatCurrency,
}: TeamMemberFormDialogProps) {
  const t = useTranslations("DashboardTeam");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingMember ? t("form.editTitle") : t("form.addTitle")}
          </DialogTitle>
          <DialogDescription>{t("form.description")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label>{t("form.fullName")}</Label>
            <Input
              placeholder={t("form.fullNamePlaceholder")}
              value={memberForm.name}
              onChange={(event) =>
                onUpdateMemberForm("name", event.target.value)
              }
            />
          </div>
          <div className="space-y-2">
            <Label>{t("form.providerDisplayName")}</Label>
            <Input
              placeholder={t("form.providerDisplayNamePlaceholder")}
              value={memberForm.providerDisplayName}
              onChange={(event) =>
                onUpdateMemberForm("providerDisplayName", event.target.value)
              }
            />
          </div>
          <div className="space-y-2">
            <Label>{t("form.email")}</Label>
            <Input
              type="email"
              placeholder={t("form.emailPlaceholder")}
              value={memberForm.email}
              onChange={(event) =>
                onUpdateMemberForm("email", event.target.value)
              }
            />
          </div>
          <div className="space-y-2">
            <Label>{t("form.phone")}</Label>
            <Input
              placeholder={t("form.phonePlaceholder")}
              value={memberForm.mobile_number}
              onChange={(event) =>
                onUpdateMemberForm("mobile_number", event.target.value)
              }
            />
          </div>
          <div className="space-y-2">
            <Label>{t("form.role")}</Label>
            <Select
              value={memberForm.role}
              onValueChange={(value) => onUpdateMemberForm("role", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("form.selectRole")} />
              </SelectTrigger>
              <SelectContent>
                {roleOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {getRoleLabel(option.value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("form.status")}</Label>
              <Select
                value={memberForm.status}
                onValueChange={(value) => onUpdateMemberForm("status", value)}
                disabled={!editingMember}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("form.selectStatus")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t("statuses.active")}</SelectItem>
                  <SelectItem value="inactive">
                    {t("statuses.inactive")}
                  </SelectItem>
                  <SelectItem value="on-leave">
                    {t("statuses.onLeave")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("form.bookingPriority")}</Label>
              <Input
                type="number"
                min="0"
                step="1"
                value={memberForm.bookingPriority}
                onChange={(event) =>
                  onUpdateMemberForm("bookingPriority", event.target.value)
                }
              />
            </div>
          </div>
          <div className="rounded-lg border border-border p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="isBookableProvider">
                  {t("form.bookableProvider")}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {t("form.bookableProviderDescription")}
                </p>
              </div>
              <Switch
                id="isBookableProvider"
                checked={memberForm.isBookableProvider}
                onCheckedChange={(checked) =>
                  onUpdateMemberForm("isBookableProvider", checked)
                }
              />
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <Label>{t("form.providerServices")}</Label>
                <p className="text-sm text-muted-foreground">
                  {t("form.providerServicesDescription")}
                </p>
              </div>
              {memberForm.serviceIds.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onUpdateMemberForm("serviceIds", [])}
                >
                  {t("actions.clearSelection")}
                </Button>
              ) : null}
            </div>

            <div className="overflow-hidden rounded-lg border border-border">
              {serviceGroups.length > 0 ? (
                <div className="divide-y divide-border">
                  {serviceGroups.map((category) => {
                    const categoryServiceIds = category.services.map(
                      (service) => service._id,
                    );
                    const selectedCount = categoryServiceIds.filter((id) =>
                      memberForm.serviceIds.includes(id),
                    ).length;
                    const allSelected =
                      categoryServiceIds.length > 0 &&
                      selectedCount === categoryServiceIds.length;

                    return (
                      <div key={category._id}>
                        <div className="flex items-center justify-between gap-3 bg-secondary/30 px-4 py-3">
                          <div>
                            <h4 className="text-sm font-medium text-foreground">
                              {category.name}
                            </h4>
                            <p className="text-xs text-muted-foreground">
                              {t("services.selectedCount", {
                                selected: selectedCount,
                                total: category.services.length,
                              })}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              onToggleCategoryServices(category.services)
                            }
                            disabled={category.services.length === 0}
                          >
                            {allSelected
                              ? t("actions.clearCategory")
                              : t("actions.selectAll")}
                          </Button>
                        </div>

                        {category.services.length > 0 ? (
                          <div className="grid gap-2 p-4 sm:grid-cols-2">
                            {category.services.map((service) => {
                              const checked = memberForm.serviceIds.includes(
                                service._id,
                              );

                              return (
                                <label
                                  key={service._id}
                                  className="flex min-h-12 cursor-pointer items-start gap-3 rounded-md border border-border bg-background px-3 py-2 transition-colors hover:border-primary/30 hover:bg-secondary/30"
                                >
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={() =>
                                      onToggleServiceSelection(service._id)
                                    }
                                    className="mt-0.5"
                                  />
                                  <span className="min-w-0">
                                    <span className="block text-sm font-medium text-foreground">
                                      {service.name}
                                    </span>
                                    <span className="block text-xs text-muted-foreground">
                                      {formatDuration(service.durationMins)} -{" "}
                                      {formatCurrency(service.price)}
                                      {!service.isActive
                                        ? ` - ${t("statuses.inactive").toLowerCase()}`
                                        : ""}
                                    </span>
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="px-4 py-3 text-sm text-muted-foreground">
                            {t("services.noneInCategory")}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="px-4 py-6 text-sm text-muted-foreground">
                  {t("services.noneFound")}
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isMemberSubmitting}
            >
              {t("actions.cancel")}
            </Button>
            <Button
              className="bg-gradient-to-r from-primary to-accent"
              onClick={onSaveMember}
              disabled={isMemberSubmitting}
            >
              {isMemberSubmitting
                ? t("actions.saving")
                : editingMember
                  ? t("actions.saveChanges")
                  : t("actions.addMember")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
