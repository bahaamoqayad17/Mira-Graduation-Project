"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Save,
  Settings2,
  Sparkles,
  MessageSquare,
  Zap,
  ThumbsDown,
  X,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  sendAiConversation,
  resetAiConversation,
  setPreferredResponse,
  updateAiSettings,
  getAiTrainingMessages,
  addAiTrainingMessage,
  updateAiTrainingMessage,
  deleteAiTrainingMessage,
} from "@/actions/ai-actions";
import type {
  Message,
  AiTrainingMessage,
  AiTrainingCustomer,
  AiSettings,
} from "@/types/ai";
import { TONE_DEFAULT_MESSAGES } from "@/types/ai";
import PlaygroundTab from "./PlaygroundTab";
import SettingsTab from "./SettingsTab";
import TrainingDataTab from "./TrainingDataTab";

const defaultAiSettings: AiSettings = {
  tone: "friendly",
  responseLength: "medium",
  useEmojis: true,
  alwaysGreetByName: true,
  askForPaymentBeforeConfirm: true,
  greetingMessage: TONE_DEFAULT_MESSAGES.friendly.greetingMessage || undefined,
  fallbackMessage: TONE_DEFAULT_MESSAGES.friendly.fallbackMessage || undefined,
};

export type { AiTrainingCustomer };

interface AITrainingProps {
  customers?: AiTrainingCustomer[];
  /** AI settings from GET businesses/ai/settings, used as-is. */
  initialAiSettings?: AiSettings | null;
  /** Training messages from GET businesses/ai/messages (server-fetched). */
  initialTrainingMessages?: AiTrainingMessage[];
}

export default function AITraining({
  customers = [],
  initialAiSettings,
  initialTrainingMessages = [],
}: AITrainingProps) {
  const t = useTranslations("DashboardAiTraining");
  const getSelectCustomerMessage = (): Message => ({
    id: 1,
    type: "ai",
    text: t("playground.initialMessage"),
    timestamp: new Date(),
  });
  const getReadyMessage = (name: string): Message => ({
    id: Date.now(),
    type: "ai",
    text: t("playground.readyMessage", { name }),
    timestamp: new Date(),
  });
  const [messages, setMessages] = useState<Message[]>([
    getSelectCustomerMessage(),
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null,
  );
  const [aiSettings, setAiSettings] = useState<AiSettings>(
    () => initialAiSettings ?? defaultAiSettings,
  );
  const customPrompt = aiSettings.customPrompt ?? "";
  const setCustomPrompt = (value: string) =>
    setAiSettings((prev) => ({ ...prev, customPrompt: value }));
  const [trainingMessages, setTrainingMessages] = useState<AiTrainingMessage[]>(
    initialTrainingMessages,
  );
  const [isSavingTraining, setIsSavingTraining] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [feedbackDialog, setFeedbackDialog] = useState({
    isOpen: false,
    message: null as Message | null,
    previousUserMessage: null as Message | null,
  });
  const [expectedResponse, setExpectedResponse] = useState("");
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isResettingConversation, setIsResettingConversation] = useState(false);

  const sendMessage = async () => {
    if (!inputMessage.trim() || !selectedCustomerId) return;

    const userMessage: Message = {
      id: Date.now(),
      type: "user",
      text: inputMessage,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setIsTyping(true);

    try {
      const result = await sendAiConversation({
        message: userMessage.text,
        customerId: selectedCustomerId,
      });

      if (result.error) {
        toast.error(result.error);
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            type: "ai",
            text: t("playground.responseErrorWithReason", {
              reason: result.error,
            }),
            timestamp: new Date(),
          },
        ]);
        return;
      }

      const aiMessage: Message = {
        id: Date.now() + 1,
        type: "ai",
        text: result.data?.reply ?? t("playground.noResponse"),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch {
      toast.error(t("toasts.aiResponseFailed"));
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          type: "ai",
          text: t("playground.genericResponseError"),
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const selectCustomer = (c: AiTrainingCustomer) => {
    setSelectedCustomerId(c._id);
    setMessages([getReadyMessage(c.name)]);
  };

  const handleMessageClick = (message: Message, index: number) => {
    if (message.type !== "ai") return;

    const previousUserMessage = messages
      .slice(0, index)
      .reverse()
      .find((m) => m.type === "user");

    if (!previousUserMessage) return;

    setFeedbackDialog({
      isOpen: true,
      message,
      previousUserMessage,
    });
    setExpectedResponse("");
  };

  const submitFeedback = async () => {
    if (
      !feedbackDialog.previousUserMessage ||
      !feedbackDialog.message ||
      !expectedResponse.trim()
    )
      return;

    setIsSubmittingFeedback(true);
    try {
      const result = await setPreferredResponse({
        preferredResponse: expectedResponse.trim(),
        userMessage: feedbackDialog.previousUserMessage.text,
        originalResponse: feedbackDialog.message.text,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }

      setFeedbackDialog({
        isOpen: false,
        message: null,
        previousUserMessage: null,
      });
      setExpectedResponse("");
      toast.success(t("toasts.preferredSaved"));
      const refetch = await getAiTrainingMessages();
      if (
        refetch &&
        "data" in refetch &&
        refetch.data &&
        typeof refetch.data === "object" &&
        Array.isArray(
          (refetch.data as { messages?: AiTrainingMessage[] }).messages,
        )
      ) {
        setTrainingMessages(
          (refetch.data as { messages: AiTrainingMessage[] }).messages,
        );
      }
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const refetchTrainingMessages = async () => {
    const result = await getAiTrainingMessages();
    if (
      result &&
      "data" in result &&
      result.data &&
      typeof result.data === "object" &&
      Array.isArray(
        (result.data as { messages?: AiTrainingMessage[] }).messages,
      )
    ) {
      setTrainingMessages(
        (result.data as { messages: AiTrainingMessage[] }).messages,
      );
    }
  };

  const addTrainingExample = () => {
    setTrainingMessages((prev) => [
      ...prev,
      {
        id: `draft-${Date.now()}`,
        type: "preferred",
        userMessage: "",
        preferredResponse: "",
        createdAt: "",
      },
    ]);
  };

  const updateTrainingExampleLocal = (
    id: string,
    field: "userMessage" | "preferredResponse",
    value: string,
  ) => {
    setTrainingMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)),
    );
  };

  const saveTrainingExample = async (id: string) => {
    const message = trainingMessages.find((m) => m.id === id);
    if (!message) return;
    const isDraft = id.startsWith("draft-");
    if (isDraft) {
      if (!message.userMessage?.trim() || !message.preferredResponse?.trim()) {
        toast.error(t("toasts.fillTrainingRequired"));
        return;
      }
      setIsSavingTraining(true);
      try {
        const result = await addAiTrainingMessage({
          userMessage: message.userMessage.trim(),
          preferredResponse: message.preferredResponse.trim(),
        });
        if (result.error) {
          toast.error(result.error);
          return;
        }
        toast.success(t("toasts.trainingAdded"));
        setEditingId(null);
        await refetchTrainingMessages();
      } finally {
        setIsSavingTraining(false);
      }
    } else {
      setIsSavingTraining(true);
      try {
        const result = await updateAiTrainingMessage({
          id,
          userMessage: message.userMessage,
          preferredResponse: message.preferredResponse,
        });
        if (result.error) {
          toast.error(result.error);
          return;
        }
        toast.success(t("toasts.trainingUpdated"));
        setEditingId(null);
        await refetchTrainingMessages();
      } finally {
        setIsSavingTraining(false);
      }
    }
  };

  const removeTrainingExample = async (id: string) => {
    if (id.startsWith("draft-")) {
      setTrainingMessages((prev) => prev.filter((m) => m.id !== id));
      setEditingId(null);
      return;
    }
    try {
      const result = await deleteAiTrainingMessage(id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(t("toasts.trainingRemoved"));
      setEditingId(null);
      await refetchTrainingMessages();
    } catch {
      toast.error(t("toasts.trainingRemoveFailed"));
    }
  };

  const startEdit = (id: string) => setEditingId(id);
  const cancelEdit = () => setEditingId(null);
  const cancelDraft = (id: string) => {
    setTrainingMessages((prev) => prev.filter((m) => m.id !== id));
    setEditingId(null);
  };

  const clearChat = async () => {
    const customer = customers.find((c) => c._id === selectedCustomerId);
    const resetMessage: Message = {
      id: Date.now(),
      type: "ai",
      text: customer
        ? t("playground.readyMessage", { name: customer.name })
        : t("playground.initialMessage"),
      timestamp: new Date(),
    };

    if (!selectedCustomerId) {
      setInputMessage("");
      setMessages([resetMessage]);
      return;
    }

    setIsResettingConversation(true);
    try {
      const result = await resetAiConversation({
        customerId: selectedCustomerId,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }

      setInputMessage("");
      setMessages([resetMessage]);
      toast.success(t("toasts.conversationReset"));
    } catch {
      toast.error(t("toasts.conversationResetFailed"));
    } finally {
      setIsResettingConversation(false);
    }
  };

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    try {
      const result = await updateAiSettings({
        tone: aiSettings.tone,
        responseLength: aiSettings.responseLength,
        useEmojis: aiSettings.useEmojis,
        alwaysGreetByName: aiSettings.alwaysGreetByName,
        askForPaymentBeforeConfirm: aiSettings.askForPaymentBeforeConfirm,
        customPrompt: aiSettings.customPrompt?.trim() ?? undefined,
        greetingMessage: aiSettings.greetingMessage?.trim() ?? undefined,
        fallbackMessage: aiSettings.fallbackMessage?.trim() ?? undefined,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(t("toasts.settingsSaved"));
    } finally {
      setIsSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline text-foreground">{t("heading")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("description")}
          </p>
        </div>
        <Button
          className="btn-gradient"
          onClick={handleSaveSettings}
          disabled={isSavingSettings}
        >
          <Save className="w-4 h-4 mr-2" />
          {isSavingSettings ? t("actions.saving") : t("actions.saveChanges")}
        </Button>
      </div>

      <Tabs defaultValue="playground" className="space-y-6">
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="playground" className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            {t("tabs.playground")}
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings2 className="w-4 h-4" />
            {t("tabs.settings")}
          </TabsTrigger>
          <TabsTrigger value="training" className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            {t("tabs.training")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="playground" className="space-y-6">
          <PlaygroundTab
            messages={messages}
            inputMessage={inputMessage}
            setInputMessage={setInputMessage}
            isTyping={isTyping}
            selectedCustomerId={selectedCustomerId}
            customers={customers}
            aiSettings={aiSettings}
            onSendMessage={sendMessage}
            onSelectCustomer={selectCustomer}
            onMessageClick={handleMessageClick}
            onClearChat={clearChat}
            isResettingConversation={isResettingConversation}
          />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <SettingsTab
            customPrompt={customPrompt}
            setCustomPrompt={setCustomPrompt}
            aiSettings={aiSettings}
            setAiSettings={setAiSettings}
          />
        </TabsContent>

        <TabsContent value="training" className="space-y-6">
          <TrainingDataTab
            messages={trainingMessages}
            isSaving={isSavingTraining}
            editingId={editingId}
            onAddExample={addTrainingExample}
            onUpdateExampleLocal={updateTrainingExampleLocal}
            onSaveExample={saveTrainingExample}
            onRemoveExample={removeTrainingExample}
            onStartEdit={startEdit}
            onCancelEdit={cancelEdit}
            onCancelDraft={cancelDraft}
          />
        </TabsContent>
      </Tabs>

      <Dialog
        open={feedbackDialog.isOpen}
        onOpenChange={(open) =>
          setFeedbackDialog((prev) => ({ ...prev, isOpen: open }))
        }
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ThumbsDown className="w-5 h-5 text-destructive" />
              {t("feedbackDialog.title")}
            </DialogTitle>
            <DialogDescription>
              {t("feedbackDialog.description")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {feedbackDialog.previousUserMessage && (
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">
                  {t("feedbackDialog.customerMessage")}
                </Label>
                <div className="p-3 rounded-lg bg-primary/10 text-sm">
                  {feedbackDialog.previousUserMessage.text}
                </div>
              </div>
            )}

            {feedbackDialog.message && (
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <X className="w-3 h-3 text-destructive" />
                  {t("feedbackDialog.currentAiResponse")}
                </Label>
                <div className="p-3 rounded-lg bg-destructive/10 text-sm line-through opacity-60">
                  {feedbackDialog.message.text}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-success" />
                {t("feedbackDialog.expectedResponse")}
              </Label>
              <Textarea
                value={expectedResponse}
                onChange={(e) => setExpectedResponse(e.target.value)}
                placeholder={t("feedbackDialog.expectedPlaceholder")}
                className="min-h-[120px]"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                setFeedbackDialog({
                  isOpen: false,
                  message: null,
                  previousUserMessage: null,
                })
              }
            >
              {t("actions.cancel")}
            </Button>
            <Button
              onClick={submitFeedback}
              disabled={!expectedResponse.trim() || isSubmittingFeedback}
              className="btn-gradient"
            >
              {isSubmittingFeedback ? (
                t("actions.saving")
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  {t("actions.addToTraining")}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
