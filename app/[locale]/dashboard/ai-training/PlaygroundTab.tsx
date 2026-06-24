"use client";

import { useRef, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { Send, RotateCcw, ThumbsDown, User, Zap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import Logo from "@/components/Logo";
import type { Message, AiTrainingCustomer, AiSettings } from "@/types/ai";

interface PlaygroundTabProps {
  messages: Message[];
  inputMessage: string;
  setInputMessage: (value: string) => void;
  isTyping: boolean;
  selectedCustomerId: string | null;
  customers: AiTrainingCustomer[];
  aiSettings: AiSettings;
  onSendMessage: () => void;
  onSelectCustomer: (c: AiTrainingCustomer) => void;
  onMessageClick: (message: Message, index: number) => void;
  onClearChat: () => Promise<void>;
  isResettingConversation: boolean;
}

export default function PlaygroundTab({
  messages,
  inputMessage,
  setInputMessage,
  isTyping,
  selectedCustomerId,
  customers,
  aiSettings,
  onSendMessage,
  onSelectCustomer,
  onMessageClick,
  onClearChat,
  isResettingConversation,
}: PlaygroundTabProps) {
  const t = useTranslations("DashboardAiTraining.playground");
  const settingsT = useTranslations("DashboardAiTraining.settings");
  const commonT = useTranslations("Common");
  const locale = useLocale();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <Card className="flex flex-col">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
            <div className="flex items-center gap-3">
              <Logo size={40} />
              <div>
                <CardTitle className="text-base">
                  {t("title")}
                </CardTitle>
                <CardDescription className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                  {t("testModeActive")}
                </CardDescription>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearChat}
              disabled={isResettingConversation || !selectedCustomerId}
            >
              {isResettingConversation ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RotateCcw className="w-4 h-4 mr-2" />
              )}
              {t("restartConversation")}
            </Button>
          </CardHeader>

          <CardContent className="flex flex-col p-0">
            <ScrollArea className="h-[400px] px-6">
              <div className="space-y-4 py-4">
                <AnimatePresence>
                  {messages.map((message, index) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className={`flex ${
                        message.type === "user"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`group relative max-w-[80%] min-w-0 rounded-2xl px-4 py-3 ${
                          message.type === "user"
                            ? "bg-primary text-primary-foreground rounded-br-md"
                            : "bg-secondary text-foreground rounded-bl-md cursor-pointer hover:ring-2 hover:ring-destructive/50"
                        }`}
                        onClick={() => onMessageClick(message, index)}
                      >
                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words break-all">
                          {message.text}
                        </p>
                        <p
                          className={`text-xs mt-1 ${
                            message.type === "user"
                              ? "text-primary-foreground/60"
                              : "text-muted-foreground"
                          }`}
                        >
                          {message.timestamp.toLocaleTimeString(locale, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        {message.type === "ai" && index > 0 && (
                          <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center">
                              <ThumbsDown className="w-3 h-3" />
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}

                  {isTyping && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-start"
                    >
                      <div className="bg-secondary rounded-2xl rounded-bl-md px-4 py-3">
                        <div className="flex gap-1">
                          <motion.span
                            className="w-2 h-2 rounded-full bg-muted-foreground/50"
                            animate={{ y: [0, -4, 0] }}
                            transition={{
                              duration: 0.6,
                              repeat: Infinity,
                              delay: 0,
                            }}
                          />
                          <motion.span
                            className="w-2 h-2 rounded-full bg-muted-foreground/50"
                            animate={{ y: [0, -4, 0] }}
                            transition={{
                              duration: 0.6,
                              repeat: Infinity,
                              delay: 0.15,
                            }}
                          />
                          <motion.span
                            className="w-2 h-2 rounded-full bg-muted-foreground/50"
                            animate={{ y: [0, -4, 0] }}
                            transition={{
                              duration: 0.6,
                              repeat: Infinity,
                              delay: 0.3,
                            }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            <div className="p-4 border-t border-border">
              <p className="text-xs text-muted-foreground mb-3 text-center">
                {t("feedbackHint")}
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSendMessage();
                }}
                className="flex gap-2"
              >
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={
                    selectedCustomerId
                      ? t("inputPlaceholder")
                      : t("selectCustomerPlaceholder")
                  }
                  className="flex-1"
                  disabled={isTyping || !selectedCustomerId}
                />
                <Button
                  type="submit"
                  className="btn-gradient"
                  disabled={isTyping || !selectedCustomerId}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              {t("customers.title")}
            </CardTitle>
            <CardDescription>
              {t("customers.description")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {customers.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                {t("customers.empty")}
              </p>
            ) : (
              <div className="space-y-2 max-h-[240px] overflow-y-auto">
                {customers.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => onSelectCustomer(c)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors hover:bg-secondary/50 ${
                      selectedCustomerId === c._id
                        ? "border-primary bg-primary/5"
                        : "border-border"
                    }`}
                  >
                    <p className="font-medium truncate">{c.name}</p>
                    {(c.email || c.mobile_number) && (
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {[c.email, c.mobile_number].filter(Boolean).join(" - ")}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              {t("currentSettings.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t("currentSettings.tone")}
              </span>
              <Badge variant="secondary">
                {settingsT(`tones.${aiSettings.tone}`)}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t("currentSettings.responseLength")}
              </span>
              <Badge variant="secondary">
                {settingsT(`length.${aiSettings.responseLength}`)}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t("currentSettings.useEmojis")}
              </span>
              <Badge variant={aiSettings.useEmojis ? "default" : "secondary"}>
                {aiSettings.useEmojis ? commonT("yes") : commonT("no")}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
