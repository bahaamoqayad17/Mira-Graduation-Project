"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Building2, Clock, Edit2, Save, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Badge } from "@/components/ui/badge";
import {
  DAYS_OF_WEEK,
  defaultBusinessHours,
  type DaySchedule,
  type TeamMemberSchedule,
} from "./types";
import { toast } from "sonner";

interface TeamAvailabilityTabProps {
  teamMembers: TeamMemberSchedule[];
  onEditAvailability: (member: TeamMemberSchedule) => void;
  getRoleColor: (role: string) => string;
}

export default function TeamAvailabilityTab({
  teamMembers,
  onEditAvailability,
  getRoleColor,
}: TeamAvailabilityTabProps) {
  const t = useTranslations("TeamAvailabilityTab");
  const [businessHours, setBusinessHours] =
    useState<Record<string, DaySchedule>>(defaultBusinessHours);

  const staffMembers = teamMembers.filter(
    (m) => m.role !== "manager" && m.role !== "receptionist",
  );

  return (
    <div className="space-y-6">
      {/* Business Hours */}
      <motion.div
        className="bg-card rounded-xl border border-border p-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">{t("businessHours.title")}</h3>
              <p className="text-sm text-muted-foreground">
                {t("businessHours.description")}
              </p>
            </div>
          </div>
          <Button
            onClick={() => toast.success(t("businessHours.saved"))}
            className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
          >
            <Save className="w-4 h-4 mr-2" />
            {t("actions.saveChanges")}
          </Button>
        </div>

        <div className="space-y-3">
          {DAYS_OF_WEEK.map((day) => (
            <div
              key={day}
              className={`flex items-center gap-4 p-4 rounded-lg border transition-colors ${
                businessHours[day].enabled
                  ? "border-primary/20 bg-gradient-to-r from-primary/5 to-transparent"
                  : "border-border bg-muted/30"
              }`}
            >
              <div className="w-20">
                <Switch
                  checked={businessHours[day].enabled}
                  onCheckedChange={(checked) =>
                    setBusinessHours((prev) => ({
                      ...prev,
                      [day]: { ...prev[day], enabled: checked },
                    }))
                  }
                />
              </div>
              <div className="w-16 font-medium text-foreground">{t(`days.${day}`)}</div>

              {businessHours[day].enabled ? (
                <div className="flex items-center gap-3 flex-1">
                  <div className="flex items-center gap-2">
                    <Label className="text-sm text-muted-foreground">
                      {t("businessHours.open")}
                    </Label>
                    <Select
                      value={businessHours[day].openTime}
                      onValueChange={(value) =>
                        setBusinessHours((prev) => ({
                          ...prev,
                          [day]: { ...prev[day], openTime: value },
                        }))
                      }
                    >
                      <SelectTrigger className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }, (_, i) => {
                          const time = `${i.toString().padStart(2, "0")}:00`;
                          return (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <span className="text-muted-foreground">—</span>
                  <div className="flex items-center gap-2">
                    <Label className="text-sm text-muted-foreground">
                      {t("businessHours.close")}
                    </Label>
                    <Select
                      value={businessHours[day].closeTime}
                      onValueChange={(value) =>
                        setBusinessHours((prev) => ({
                          ...prev,
                          [day]: { ...prev[day], closeTime: value },
                        }))
                      }
                    >
                      <SelectTrigger className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }, (_, i) => {
                          const time = `${i.toString().padStart(2, "0")}:00`;
                          return (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">{t("businessHours.closed")}</p>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Staff Availability */}
      <motion.div
        className="bg-card rounded-xl border border-border p-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.3,
          delay: 0.1,
          ease: [0.25, 0.1, 0.25, 1],
        }}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-accent/10 to-primary/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                {t("staff.title")}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t("staff.description")}
              </p>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {staffMembers.map((member) => (
            <motion.div
              key={member.id}
              className="p-4 rounded-lg border border-border hover:border-primary/30 transition-all bg-background"
              whileHover={{ y: -2 }}
            >
              <div className="flex items-center gap-3 mb-4">
                <Avatar className="w-10 h-10 border border-border">
                  <AvatarImage src={member.avatar} />
                  <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/10 text-foreground text-sm">
                    {member.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium text-foreground text-sm">
                    {member.name}
                  </p>
                  <Badge
                    variant="outline"
                    className={`text-xs ${getRoleColor(member.role)}`}
                  >
                    {t(`roles.${member.role}`)}
                  </Badge>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {member.workingHours.start} - {member.workingHours.end}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {DAYS_OF_WEEK.map((day) => (
                    <span
                      key={day}
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        member.workingDays.includes(day)
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {day}
                    </span>
                  ))}
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => onEditAvailability(member)}
              >
                <Edit2 className="w-3.5 h-3.5 mr-2" />
                {t("actions.editAvailability")}
              </Button>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
