"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  Plus,
  Trash2,
  Save,
  Sparkles,
  Pencil,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AiTrainingMessage } from "@/types/ai";

function isDraftId(id: string) {
  return id.startsWith("draft-");
}

interface TrainingDataTabProps {
  messages: AiTrainingMessage[];
  isSaving?: boolean;
  editingId: string | null;
  onAddExample: () => void;
  onUpdateExampleLocal: (
    id: string,
    field: "userMessage" | "preferredResponse",
    value: string,
  ) => void;
  onSaveExample: (id: string) => void;
  onRemoveExample: (id: string) => void;
  onStartEdit: (id: string) => void;
  onCancelEdit: () => void;
  onCancelDraft: (id: string) => void;
}

export default function TrainingDataTab({
  messages,
  isSaving = false,
  editingId,
  onAddExample,
  onUpdateExampleLocal,
  onSaveExample,
  onRemoveExample,
  onStartEdit,
  onCancelEdit,
  onCancelDraft,
}: TrainingDataTabProps) {
  const t = useTranslations("DashboardAiTraining.training");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              {t("title")}
            </CardTitle>
            <CardDescription>
              {t("description")}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={onAddExample}
              className="btn-gradient"
              disabled={isSaving}
            >
              <Plus className="w-4 h-4 mr-2" />
              {t("actions.addExample")}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {messages.map((message, index) => {
          const isDraft = isDraftId(message.id);
          const isEditing = editingId === message.id;
          const canEdit = isDraft || isEditing;

          return (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 rounded-xl border border-border space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </span>
                  <span className="font-medium">
                    {isDraft ? t("newExample") : t("trainingExample")}
                  </span>
                  {!isDraft && message.vectorized && (
                    <Badge className="bg-success/10 text-success border-success/20">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      {t("status.vectorized")}
                    </Badge>
                  )}
                  {!isDraft && message.vectorized === false && (
                    <Badge
                      variant="secondary"
                      className="text-muted-foreground"
                    >
                      <AlertCircle className="w-3 h-3 mr-1" />
                      {t("status.notVectorized")}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {canEdit ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onSaveExample(message.id)}
                        disabled={
                          isSaving ||
                          !message.userMessage?.trim() ||
                          !message.preferredResponse?.trim()
                        }
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {t("actions.save")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          isDraft ? onCancelDraft(message.id) : onCancelEdit()
                        }
                        disabled={isSaving}
                      >
                        <X className="w-4 h-4 mr-2" />
                        {t("actions.cancel")}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onStartEdit(message.id)}
                        disabled={isSaving}
                      >
                        <Pencil className="w-4 h-4 mr-2" />
                        {t("actions.edit")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onRemoveExample(message.id)}
                        className="text-destructive hover:text-destructive"
                        disabled={isSaving}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    {t("fields.customerMessage")}
                  </Label>
                  <Textarea
                    value={message.userMessage}
                    onChange={(e) =>
                      onUpdateExampleLocal(
                        message.id,
                        "userMessage",
                        e.target.value,
                      )
                    }
                    placeholder={t("placeholders.customerMessage")}
                    className="min-h-[100px]"
                    disabled={!canEdit || isSaving}
                    readOnly={!canEdit}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-success" />
                    {t("fields.preferredResponse")}
                  </Label>
                  <Textarea
                    value={message.preferredResponse}
                    onChange={(e) =>
                      onUpdateExampleLocal(
                        message.id,
                        "preferredResponse",
                        e.target.value,
                      )
                    }
                    placeholder={t("placeholders.preferredResponse")}
                    className="min-h-[100px]"
                    disabled={!canEdit || isSaving}
                    readOnly={!canEdit}
                  />
                  {message.originalResponse ? (
                    <p className="text-xs text-muted-foreground mt-1">
                      {t("original", { response: message.originalResponse })}
                    </p>
                  ) : null}
                </div>
              </div>
            </motion.div>
          );
        })}

        {messages.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>{t("empty.title")}</p>
            <p className="text-sm">
              {t("empty.description")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
