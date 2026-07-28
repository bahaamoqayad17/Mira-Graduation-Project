"use client";

import { useTranslations } from "next-intl";
import { Coffee, Plus, Save, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { DaySchedule } from "./types";

type AvailabilityMember = {
  name: string;
  avatar?: string;
};

interface TeamAvailabilityDialogProps {
  open: boolean;
  editingMemberAvailability: AvailabilityMember | null;
  memberAvailability: Record<string, DaySchedule>;
  daysOfWeek: string[];
  timeSlots: string[];
  isAvailabilitySaving: boolean;
  isAvailabilityLoading: boolean;
  onOpenChange: (open: boolean) => void;
  setMemberAvailability: React.Dispatch<
    React.SetStateAction<Record<string, DaySchedule>>
  >;
  addBreakToMember: (day: string) => void;
  removeBreakFromMember: (day: string, breakId: string) => void;
  updateMemberBreak: (
    day: string,
    breakId: string,
    field: "name" | "startTime" | "endTime",
    value: string,
  ) => void;
  handleSaveAvailability: () => void;
}

export default function TeamAvailabilityDialog({
  open,
  editingMemberAvailability,
  memberAvailability,
  daysOfWeek,
  timeSlots,
  isAvailabilitySaving,
  isAvailabilityLoading,
  onOpenChange,
  setMemberAvailability,
  addBreakToMember,
  removeBreakFromMember,
  updateMemberBreak,
  handleSaveAvailability,
}: TeamAvailabilityDialogProps) {
  const t = useTranslations("DashboardTeam");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            {editingMemberAvailability ? (
              <Avatar className="h-12 w-12 border-2 border-primary/30">
                <AvatarImage src={editingMemberAvailability.avatar} />
                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/10 text-foreground">
                  {editingMemberAvailability.name
                    .split(" ")
                    .map((namePart) => namePart[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
            ) : null}
            <div>
              <DialogTitle>
                {t("availability.memberTitle", {
                  name: editingMemberAvailability?.name ?? "",
                })}
              </DialogTitle>
              <DialogDescription>
                {t("availability.memberDescription")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="mt-4 max-h-[450px] space-y-3 overflow-y-auto pr-1">
          {daysOfWeek.map((day) => (
            <div
              key={day}
              className={`overflow-hidden rounded-lg border transition-colors ${
                memberAvailability[day]?.enabled
                  ? "border-primary/20"
                  : "border-border bg-muted/30"
              }`}
            >
              <div
                className={`flex items-center gap-3 p-3 ${
                  memberAvailability[day]?.enabled
                    ? "bg-gradient-to-r from-primary/5 to-transparent"
                    : ""
                }`}
              >
                <Switch
                  checked={memberAvailability[day]?.enabled || false}
                  onCheckedChange={(checked) =>
                    setMemberAvailability((current) => ({
                      ...current,
                      [day]: {
                        ...current[day],
                        enabled: checked,
                        breaks: checked ? current[day]?.breaks || [] : [],
                      },
                    }))
                  }
                />
                <div className="w-12 text-sm font-medium text-foreground">
                  {t(`days.${day}`)}
                </div>

                {memberAvailability[day]?.enabled ? (
                  <div className="flex flex-1 items-center gap-2">
                    <Select
                      value={memberAvailability[day]?.openTime || "09:00"}
                      onValueChange={(value) =>
                        setMemberAvailability((current) => ({
                          ...current,
                          [day]: { ...current[day], openTime: value },
                        }))
                      }
                    >
                      <SelectTrigger className="h-8 w-24 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {timeSlots.map((time) => (
                          <SelectItem key={time} value={time}>
                            {time}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-muted-foreground">
                      {t("availability.to")}
                    </span>
                    <Select
                      value={memberAvailability[day]?.closeTime || "18:00"}
                      onValueChange={(value) =>
                        setMemberAvailability((current) => ({
                          ...current,
                          [day]: { ...current[day], closeTime: value },
                        }))
                      }
                    >
                      <SelectTrigger className="h-8 w-24 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {timeSlots.map((time) => (
                          <SelectItem key={time} value={time}>
                            {time}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {memberAvailability[day]?.breaks?.length > 0 ? (
                      <Badge
                        variant="outline"
                        className="ml-2 border-accent/20 bg-accent/10 text-xs text-accent"
                      >
                        <Coffee className="mr-1 h-3 w-3" />
                        {memberAvailability[day].breaks.length}
                      </Badge>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-xs italic text-muted-foreground">
                    {t("availability.notWorking")}
                  </p>
                )}
              </div>

              {memberAvailability[day]?.enabled ? (
                <div className="border-t border-border/50 bg-secondary/20 px-3 pb-3 pt-1">
                  <div className="mb-2 flex items-center justify-between">
                    <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Coffee className="h-3 w-3" />
                      {t("availability.breaks")}
                    </Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => addBreakToMember(day)}
                      className="h-6 px-2 text-xs"
                    >
                      <Plus className="mr-1 h-3 w-3" />
                      {t("actions.add")}
                    </Button>
                  </div>

                  {memberAvailability[day]?.breaks?.length === 0 ? (
                    <p className="text-[11px] italic text-muted-foreground">
                      {t("availability.noBreaks")}
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {memberAvailability[day]?.breaks?.map((breakItem) => (
                        <div
                          key={breakItem.id}
                          className="flex items-center gap-2 rounded border border-border bg-background p-2"
                        >
                          <Input
                            value={breakItem.name}
                            onChange={(event) =>
                              updateMemberBreak(
                                day,
                                breakItem.id,
                                "name",
                                event.target.value,
                              )
                            }
                            className="h-6 w-20 px-2 text-xs"
                            placeholder={t("availability.breakNamePlaceholder")}
                          />
                          <Select
                            value={breakItem.startTime}
                            onValueChange={(value) =>
                              updateMemberBreak(
                                day,
                                breakItem.id,
                                "startTime",
                                value,
                              )
                            }
                          >
                            <SelectTrigger className="h-6 w-20 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {timeSlots.map((time) => (
                                <SelectItem key={time} value={time}>
                                  {time}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <span className="text-xs text-muted-foreground">
                            -
                          </span>
                          <Select
                            value={breakItem.endTime}
                            onValueChange={(value) =>
                              updateMemberBreak(
                                day,
                                breakItem.id,
                                "endTime",
                                value,
                              )
                            }
                          >
                            <SelectTrigger className="h-6 w-20 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {timeSlots.map((time) => (
                                <SelectItem key={time} value={time}>
                                  {time}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              removeBreakFromMember(day, breakItem.id)
                            }
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-end gap-3 border-t border-border pt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isAvailabilitySaving}
          >
            {t("actions.cancel")}
          </Button>
          <Button
            className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
            onClick={handleSaveAvailability}
            disabled={isAvailabilitySaving || isAvailabilityLoading}
          >
            <Save className="mr-2 h-4 w-4" />
            {isAvailabilitySaving
              ? t("actions.saving")
              : t("actions.saveAvailability")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
