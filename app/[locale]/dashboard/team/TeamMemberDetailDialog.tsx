"use client";

import { useTranslations } from "next-intl";
import { Edit2, Mail, Phone, Scissors, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type TeamMemberDetail = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  avatar?: string;
  status: string;
  hireDate: string;
  rating: number;
  totalBookings: number;
  revenue: number;
  workingDays: string[];
  workingHours: { start: string; end: string };
  services: string[];
  serviceIds: string[];
  isBookableProvider: boolean;
  providerDisplayName: string;
  bookingPriority: number;
  bio: string;
};

interface TeamMemberDetailDialogProps {
  selectedMember: TeamMemberDetail | null;
  formatCurrency: (value: number) => string;
  getRoleLabel: (role: string) => string;
  getStatusLabel: (status: string) => string;
  getStatusColor: (status: string) => string;
  getRoleColor: (role: string) => string;
  serviceNameById: Map<string, string>;
  onOpenChange: (open: boolean) => void;
  onEditMember: (member: TeamMemberDetail) => void;
}

export default function TeamMemberDetailDialog({
  selectedMember,
  formatCurrency,
  getRoleLabel,
  getStatusLabel,
  getStatusColor,
  getRoleColor,
  serviceNameById,
  onOpenChange,
  onEditMember,
}: TeamMemberDetailDialogProps) {
  const t = useTranslations("DashboardTeam");

  return (
    <Dialog open={!!selectedMember} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        {selectedMember ? (
          <>
            <DialogHeader>
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border-2 border-primary/30">
                  <AvatarImage src={selectedMember.avatar} />
                  <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/10 text-xl text-foreground">
                    {selectedMember.name
                      .split(" ")
                      .map((namePart) => namePart[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <DialogTitle className="text-xl">
                    {selectedMember.name}
                  </DialogTitle>
                  <DialogDescription className="mt-1 flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={getRoleColor(selectedMember.role)}
                    >
                      {getRoleLabel(selectedMember.role)}
                    </Badge>
                    <Badge className={getStatusColor(selectedMember.status)}>
                      {getStatusLabel(selectedMember.status)}
                    </Badge>
                  </DialogDescription>
                </div>
                <Button
                  variant="outline"
                  className="ml-auto"
                  onClick={() => onEditMember(selectedMember)}
                >
                  <Edit2 className="mr-2 h-4 w-4" />
                  {t("actions.edit")}
                </Button>
              </div>
            </DialogHeader>

            <div className="mt-4 space-y-6">
              <div>
                <h4 className="mb-2 text-sm font-medium text-foreground">
                  {t("detail.about")}
                </h4>
                <p className="text-sm text-muted-foreground">
                  {selectedMember.bio}
                </p>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-medium text-foreground">
                  {t("detail.contactInformation")}
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    {selectedMember.email}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    {selectedMember.phone}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="rounded-lg bg-gradient-to-br from-primary/10 to-transparent p-4 text-center">
                  <p className="bg-gradient-to-r from-primary to-accent bg-clip-text text-2xl font-semibold text-transparent">
                    {selectedMember.totalBookings}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("detail.totalBookings")}
                  </p>
                </div>
                <div className="rounded-lg bg-secondary p-4 text-center">
                  <p className="text-2xl font-semibold text-foreground">
                    {formatCurrency(selectedMember.revenue)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("detail.revenue")}
                  </p>
                </div>
                <div className="rounded-lg bg-secondary p-4 text-center">
                  <p className="flex items-center justify-center gap-1 text-2xl font-semibold text-foreground">
                    <Star className="h-5 w-5 fill-primary text-primary" />
                    {selectedMember.rating}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("detail.rating")}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-medium text-foreground">
                  {t("detail.workSchedule")}
                </h4>
                <div className="mb-3 flex flex-wrap gap-2">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                    (day) => (
                      <Badge
                        key={day}
                        variant="outline"
                        className={
                          selectedMember.workingDays.includes(day)
                            ? "border-primary/20 bg-primary/10 text-primary"
                            : "text-muted-foreground"
                        }
                      >
                        {t(`days.${day}`)}
                      </Badge>
                    ),
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {t("detail.workingHours", {
                    start: selectedMember.workingHours.start,
                    end: selectedMember.workingHours.end,
                  })}
                </p>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-medium text-foreground">
                  {t("detail.providerSettings")}
                </h4>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-border bg-secondary/30 p-3">
                    <p className="text-xs text-muted-foreground">
                      {t("detail.bookable")}
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {selectedMember.isBookableProvider ? t("yes") : t("no")}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/30 p-3">
                    <p className="text-xs text-muted-foreground">
                      {t("detail.displayName")}
                    </p>
                    <p className="truncate text-sm font-medium text-foreground">
                      {selectedMember.providerDisplayName || selectedMember.name}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/30 p-3">
                    <p className="text-xs text-muted-foreground">
                      {t("detail.priority")}
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {selectedMember.bookingPriority}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-medium text-foreground">
                  {t("detail.services")}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedMember.serviceIds.length > 0 ? (
                    selectedMember.serviceIds.map((serviceId) => (
                      <Badge
                        key={serviceId}
                        variant="secondary"
                        className="bg-secondary"
                      >
                        <Scissors className="mr-1 h-3 w-3" />
                        {serviceNameById.get(serviceId) || serviceId}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="secondary" className="bg-secondary">
                      <Scissors className="mr-1 h-3 w-3" />
                      {t("services.allServices")}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
