"use client";

import { motion } from "framer-motion";
import { Eye, MessageSquareText, PenSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import AdminSubpageNav, {
  settingsSubpageItems,
} from "@/components/admin/AdminSubpageNav";
import type {
  AdminSettingsTemplatesPageData,
  AdminTemplateMetric,
} from "@/types/admin";

const iconMap = {
  active: MessageSquareText,
  review: Eye,
  surfaces: PenSquare,
};

export default function AdminTemplatesClient({
  data,
}: {
  data: AdminSettingsTemplatesPageData;
}) {
  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div>
        <h1 className="text-2xl font-medium text-foreground">Templates</h1>
        <p className="mt-1 text-muted-foreground">
          Message-template controls for onboarding, reminders, billing, and customer communication.
        </p>
      </div>

      <AdminSubpageNav items={settingsSubpageItems} />

      <div className="grid gap-4 md:grid-cols-3">
        {data.metrics.map((item: AdminTemplateMetric) => {
          const Icon = iconMap[item.icon];
          return (
            <div key={item.label} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                  <p className="mt-2 text-2xl font-semibold text-foreground">{item.value}</p>
                </div>
                <div className="rounded-lg bg-secondary/60 p-2">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {data.templates.map((template) => (
          <div key={template.name} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-medium text-foreground">{template.name}</h2>
              <Badge variant="outline">{template.channel}</Badge>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Variables: {template.variables.join(", ")}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Last updated by {template.updatedBy}
            </p>
            <div className="mt-5 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.message(`Template preview is not wired yet for ${template.name}.`)}
              >
                Preview
              </Button>
              <Button
                size="sm"
                onClick={() => toast.message(`Template editing still needs its dedicated editor for ${template.name}.`)}
              >
                Edit
              </Button>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
