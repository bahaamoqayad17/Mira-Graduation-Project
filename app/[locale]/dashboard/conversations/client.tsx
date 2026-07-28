"use client";

import { useState, useMemo, useEffect, useLayoutEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
    Search,
    MoreVertical,
    Send,
    User,
    Bot,
    Power,
    AlertCircle,
    Phone,
    Video,
    QrCode,
    ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import FeedbackLinkModal from "@/components/dashboard/FeedbackLinkModal";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type {
    ApiConversation,
    ApiMessage,
    ApiConversationCustomer,
} from "@/types/conversation";
import {
    toggleConversationAi,
    sendConversationMessage,
} from "@/actions/conversations-actions";
import { createCustomerFeedbackToken } from "@/actions/feedback-actions";
import { toast } from "sonner";

function getCustomerName(c: ApiConversation, fallback: string): string {
    const cust = c.customer;
    if (typeof cust === "object" && cust !== null && "name" in cust) {
        return (cust as ApiConversationCustomer).name ?? fallback;
    }
    return fallback;
}

function getCustomerPhone(c: ApiConversation): string {
    const cust = c.customer;
    if (typeof cust === "object" && cust !== null && "mobile_number" in cust) {
        return (cust as ApiConversationCustomer).mobile_number ?? "";
    }
    return "";
}

function getCustomerId(c: ApiConversation): string | null {
    const cust = c.customer;
    if (typeof cust === "string") return cust;
    if (typeof cust === "object" && cust !== null && "_id" in cust) {
        return (cust as ApiConversationCustomer)._id;
    }
    return null;
}

function getCompletedBookingFlows(c: ApiConversation): number | undefined {
    const value = c.completedBookingFlows;
    return typeof value === "number" ? value : undefined;
}

const toAbsoluteUrl = (url: string) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `${window.location.origin}${url.startsWith("/") ? url : `/${url}`}`;
};

function getResultErrorMessage(result: unknown): string | null {
    if (!result || typeof result !== "object" || !("error" in result)) {
        return null;
    }

    return typeof result.error === "string" ? result.error : "Something went wrong.";
}

function getResultDisableAi(result: unknown): boolean | null {
    if (result && typeof result === "object" && "disable_ai_agent" in result) {
        return typeof result.disable_ai_agent === "boolean"
            ? result.disable_ai_agent
            : null;
    }

    if (
        result &&
        typeof result === "object" &&
        "data" in result &&
        result.data &&
        typeof result.data === "object" &&
        "disable_ai_agent" in result.data
    ) {
        return typeof result.data.disable_ai_agent === "boolean"
            ? result.data.disable_ai_agent
            : null;
    }

    return null;
}

function formatRelativeTime(iso: string | undefined, locale: string): string {
    if (!iso) return "";
    try {
        const date = new Date(iso);
        const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
        const absSeconds = Math.abs(diffSeconds);
        const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

        if (absSeconds < 60) return rtf.format(diffSeconds, "second");
        const diffMinutes = Math.round(diffSeconds / 60);
        if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, "minute");
        const diffHours = Math.round(diffMinutes / 60);
        if (Math.abs(diffHours) < 24) return rtf.format(diffHours, "hour");
        return rtf.format(Math.round(diffHours / 24), "day");
    } catch {
        return "";
    }
}

function formatMessageTime(iso: string, locale: string): string {
    try {
        const d = new Date(iso);
        const now = new Date();
        const diffMs = now.getTime() - d.getTime();
        if (diffMs < 24 * 60 * 60 * 1000) {
            return new Intl.DateTimeFormat(locale, {
                hour: "numeric",
                minute: "2-digit",
            }).format(d);
        }
        return formatRelativeTime(iso, locale);
    } catch {
        return "";
    }
}

function messageSender(msg: ApiMessage): "customer" | "ai" | "user" {
    if (msg.direction === "inbound") return "customer";
    const kind = msg.sender?.kind;
    if (kind === "ai") return "ai";
    return "user";
}

interface ConversationsClientProps {
    data: ApiConversation[];
    onToggleAi?: (
        conversationId: string,
        currentConversation: ApiConversation,
    ) => Promise<ApiConversation | { disable_ai_agent: boolean } | void>;
    onSendMessage?: (
        conversationId: string,
        message: {
            content: string;
            direction: "outbound";
            sender: { kind: "user"; label: string };
        },
        currentConversation: ApiConversation,
    ) => Promise<ApiMessage | ApiConversation | void>;
    disableFeedbackLink?: boolean;
}

export default function Conversations({
    data = [],
    onToggleAi,
    onSendMessage,
    disableFeedbackLink = false,
}: ConversationsClientProps) {
    const t = useTranslations("DashboardConversations");
    const locale = useLocale();
    const initialList = Array.isArray(data) ? data : [];
    const [conversations, setConversations] =
        useState<ApiConversation[]>(initialList);
    const [selectedId, setSelectedId] = useState<string | null>(
        initialList[0]?._id ?? null
    );
    const [newMessage, setNewMessage] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [filterTab, setFilterTab] = useState<"all" | "pending" | "resolved">(
        "all"
    );
    const [showMobileList, setShowMobileList] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [isTogglingAi, setIsTogglingAi] = useState(false);
    const [isGeneratingFeedbackLink, setIsGeneratingFeedbackLink] =
        useState(false);
    const [feedbackLinkModalOpen, setFeedbackLinkModalOpen] = useState(false);
    const [feedbackLink, setFeedbackLink] = useState("");
    const messagesContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const list = Array.isArray(data) ? data : [];
        setConversations(list);
        if (
            list.length > 0 &&
            (!selectedId || !list.some((c) => c._id === selectedId))
        ) {
            setSelectedId(list[0]._id);
        } else if (list.length === 0) {
            setSelectedId(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    const selectedConversation = useMemo(
        () => conversations.find((c) => c._id === selectedId) ?? null,
        [conversations, selectedId]
    );

    const messages = selectedConversation?.messages ?? [];

    useLayoutEffect(() => {
        const container = messagesContainerRef.current;
        if (!container) return;

        container.scrollTop = container.scrollHeight;
    }, [selectedId, messages.length]);

    const filteredConversations = useMemo(() => {
        return conversations.filter((conv) => {
            const name = getCustomerName(conv, t("fallback.unknown")).toLowerCase();
            const phone = getCustomerPhone(conv);
            const matchesSearch =
                name.includes(searchQuery.toLowerCase()) ||
                phone.includes(searchQuery);
            const matchesFilter =
                filterTab === "all" ||
                (filterTab === "resolved" && conv.status === "resolved") ||
                (filterTab === "pending" && conv.status !== "resolved");
            return matchesSearch && matchesFilter;
        });
    }, [conversations, searchQuery, filterTab, t]);

    const handleToggleAI = async (id: string) => {
        setIsTogglingAi(true);
        const currentConversation = conversations.find((conversation) => conversation._id === id);
        const result = currentConversation && onToggleAi
            ? await onToggleAi(id, currentConversation)
            : await toggleConversationAi(id);
        setIsTogglingAi(false);
        const errorMessage = getResultErrorMessage(result);
        if (errorMessage) {
            toast.error(errorMessage);
            return;
        }
        setConversations((prev) =>
            prev.map((c) =>
                c._id === id
                    ? {
                        ...c,
                        disable_ai_agent: getResultDisableAi(result) ?? !c.disable_ai_agent,
                    }
                    : c
            )
        );
    };

    const handleSendMessage = async () => {
        const content = newMessage.trim();
        if (!content || !selectedId) return;
        setIsSending(true);
        const currentConversation = conversations.find((conversation) => conversation._id === selectedId);
        const payload = {
            content,
            direction: "outbound",
            sender: { kind: "user", label: t("sender.staff") },
        } as const;
        const result = currentConversation && onSendMessage
            ? await onSendMessage(selectedId, payload, currentConversation)
            : await sendConversationMessage(selectedId, payload);
        setIsSending(false);
        const errorMessage = getResultErrorMessage(result);
        if (errorMessage) {
            toast.error(errorMessage);
            return;
        }
        setNewMessage("");
        setConversations((prev) =>
            prev.map((c) => {
                if (c._id !== selectedId) return c;
                const optimisticMessage: ApiMessage = {
                    _id: `temp-${Date.now()}`,
                    conversation: selectedId,
                    direction: "outbound",
                    sender: { kind: "user", label: t("sender.staff") },
                    content,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
                const nextMessage =
                    result && typeof result === "object" && "_id" in result && "content" in result
                        ? (result as ApiMessage)
                        : optimisticMessage;
                const nextConversation =
                    result && typeof result === "object" && "_id" in result && "messages" in result
                        ? (result as ApiConversation)
                        : null;

                if (nextConversation) {
                    return nextConversation;
                }
                return {
                    ...c,
                    messages: [...(c.messages ?? []), nextMessage],
                    lastMessagePreview: content,
                    lastMessageAt: new Date().toISOString(),
                };
            })
        );
    };

    const handleGenerateCustomerFeedbackLink = async () => {
        if (!selectedConversation) return;

        const customerId = getCustomerId(selectedConversation);
        if (!customerId) {
            toast.error(t("feedback.missingCustomer"));
            return;
        }

        setFeedbackLink("");
        setFeedbackLinkModalOpen(true);
        setIsGeneratingFeedbackLink(true);

        const result = await createCustomerFeedbackToken({
            customerId,
            completedBookingFlows: getCompletedBookingFlows(selectedConversation),
            source: "dashboard",
        });

        setIsGeneratingFeedbackLink(false);

        if ("error" in result) {
            toast.error(typeof result.error === "string" ? result.error : "Something went wrong.");
            setFeedbackLinkModalOpen(false);
            return;
        }

        setFeedbackLink(toAbsoluteUrl(result.data.url));
    };

    const selectConversation = (id: string) => {
        setSelectedId(id);
        setShowMobileList(false);
    };

    const aiEnabled = selectedConversation
        ? !selectedConversation.disable_ai_agent
        : true;
    const filterLabels = {
        all: t("filters.all"),
        pending: t("filters.pending"),
        resolved: t("filters.resolved"),
    };

    return (
        <motion.div
            className="h-[calc(100vh-8rem)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
        >
            <FeedbackLinkModal
                open={feedbackLinkModalOpen}
                onOpenChange={setFeedbackLinkModalOpen}
                title={t("feedback.title")}
                description={t("feedback.description")}
                url={feedbackLink}
                isLoading={isGeneratingFeedbackLink}
            />
            <div className="flex h-full rounded-xl border border-border overflow-hidden bg-card">
                {/* Conversation list */}
                <div
                    className={`w-full md:w-80 border-r border-border flex flex-col ${!showMobileList ? "hidden md:flex" : "flex"
                        }`}
                >
                    {/* Search */}
                    <div className="p-4 border-b border-border">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder={t("searchPlaceholder")}
                                className="pl-9 h-9"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Filter tabs */}
                    <div className="px-4 py-2 border-b border-border flex gap-2">
                        {(["all", "pending", "resolved"] as const).map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setFilterTab(tab)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${filterTab === tab
                                    ? "bg-gradient-to-r from-primary/10 to-accent/10 text-primary"
                                    : "text-muted-foreground hover:text-foreground"
                                    }`}
                            >
                                {filterLabels[tab]}
                            </button>
                        ))}
                    </div>

                    {/* Conversation list */}
                    <div className="flex-1 overflow-y-auto">
                        {filteredConversations.map((conv, index) => {
                            const name = getCustomerName(conv, t("fallback.unknown"));
                            const isSelected = selectedId === conv._id;
                            const convAiEnabled = !conv.disable_ai_agent;
                            return (
                            <motion.button
                                    key={conv._id}
                                    onClick={() => selectConversation(conv._id)}
                                    className={`w-full px-4 py-4 text-left border-b border-border hover:bg-secondary/50 transition-colors ${isSelected
                                            ? "bg-gradient-to-r from-primary/5 to-transparent"
                                            : ""
                                        }`}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.03 }}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center text-sm text-primary flex-shrink-0">
                                            {name
                                                .split(" ")
                                                .map((n) => n[0])
                                                .join("") || "?"}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-medium text-foreground text-sm truncate">
                                                        {name}
                                                    </span>
                                                    {!convAiEnabled && (
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <span>
                                                                <Badge
                                                                    variant="outline"
                                                                    className="text-[10px] px-1.5 py-0 h-4 border-warning text-warning"
                                                                >
                                                                    {t("badges.manual")}
                                                                </Badge>
                                                                </span>
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                {t("tooltips.aiDisabled")}
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    )}
                                                </div>
                                                <span className="text-xs text-muted-foreground flex-shrink-0">
                                                    {formatRelativeTime(conv.lastMessageAt, locale)}
                                                </span>
                                            </div>
                                            <p className="text-sm text-muted-foreground truncate">
                                                {conv.lastMessagePreview || t("empty.noMessages")}
                                            </p>
                                        </div>
                                    </div>
                                </motion.button>
                            );
                        })}
                    </div>
                </div>

                {/* Conversation detail */}
                <div
                    className={`flex-1 flex flex-col ${showMobileList ? "hidden md:flex" : "flex"
                        }`}
                >
                    {selectedConversation ? (
                        <>
                            {/* Header */}
                            <div className="h-16 px-4 sm:px-6 border-b border-border flex items-center justify-between gap-2">
                                <div className="flex items-center gap-3 min-w-0">
                                    <button
                                        className="md:hidden p-2 -ml-2 text-muted-foreground"
                                        onClick={() => setShowMobileList(true)}
                                    >
                                        <ChevronLeft size={20} />
                                    </button>
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center text-sm text-primary shrink-0">
                                        {getCustomerName(selectedConversation, t("fallback.unknown"))
                                            .split(" ")
                                            .map((n) => n[0])
                                            .join("") || "?"}
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="font-medium text-foreground truncate">
                                            {getCustomerName(selectedConversation, t("fallback.unknown"))}
                                        </h2>
                                        <p className="text-xs text-muted-foreground truncate">
                                            {getCustomerPhone(selectedConversation) || t("fallback.noPhone")}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    {/* AI Toggle */}
                                    <div
                                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${aiEnabled
                                                ? "bg-success/10 text-success"
                                                : "bg-warning/10 text-warning"
                                            }`}
                                    >
                                        <Bot size={14} />
                                        <span className="hidden sm:inline">
                                            {aiEnabled ? t("ai.active") : t("ai.manualMode")}
                                        </span>
                                        <Switch
                                            checked={aiEnabled}
                                            onCheckedChange={() =>
                                                selectedId && handleToggleAI(selectedId)
                                            }
                                            disabled={isTogglingAi}
                                            className="scale-75"
                                        />
                                    </div>

                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <button className="p-2 text-muted-foreground hover:text-foreground transition-colors">
                                                <MoreVertical size={18} />
                                            </button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem>
                                                <Phone size={14} className="mr-2" />
                                                {t("menu.callCustomer")}
                                            </DropdownMenuItem>
                                            <DropdownMenuItem>
                                                <Video size={14} className="mr-2" />
                                                {t("menu.videoCall")}
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onClick={handleGenerateCustomerFeedbackLink}
                                                disabled={isGeneratingFeedbackLink || disableFeedbackLink}
                                            >
                                                <QrCode size={14} className="mr-2" />
                                                {t("menu.feedbackLink")}
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() =>
                                                    selectedId && handleToggleAI(selectedId)
                                                }
                                                disabled={isTogglingAi}
                                            >
                                                <Power size={14} className="mr-2" />
                                                {aiEnabled ? t("menu.disableAi") : t("menu.enableAi")}
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem className="text-destructive">
                                                <AlertCircle size={14} className="mr-2" />
                                                {t("menu.markSpam")}
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>

                            {/* AI Status Banner */}
                            {!aiEnabled && (
                                <motion.div
                                    className="px-4 py-3 bg-warning/10 border-b border-warning/20 flex items-center justify-between gap-4"
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                >
                                    <div className="flex items-center gap-2 text-sm text-warning">
                                        <AlertCircle size={16} />
                                        <span>{t("ai.disabledBanner")}</span>
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="shrink-0 text-xs border-warning text-warning hover:bg-warning/10"
                                        onClick={() =>
                                            selectedId && handleToggleAI(selectedId)
                                        }
                                        disabled={isTogglingAi}
                                    >
                                        {t("menu.enableAi")}
                                    </Button>
                                </motion.div>
                            )}

                            {/* Messages */}
                            <div
                                ref={messagesContainerRef}
                                className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"
                            >
                                {messages.map((message, index) => {
                                    const sender = messageSender(message);
                                    const isCustomer = sender === "customer";
                                    return (
                                        <motion.div
                                            key={message._id}
                                            className={`flex gap-3 ${isCustomer ? "flex-row-reverse" : ""
                                                }`}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: index * 0.05 }}
                                        >
                                            <div
                                                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${sender === "ai"
                                                        ? "bg-gradient-to-br from-primary/20 to-accent/10 text-primary"
                                                        : sender === "user"
                                                            ? "bg-gradient-to-br from-accent/20 to-primary/10 text-accent"
                                                            : "bg-secondary text-muted-foreground"
                                                    }`}
                                            >
                                                {sender === "ai" ? (
                                                    <Bot size={16} />
                                                ) : (
                                                    <User size={16} />
                                                )}
                                            </div>
                                            <div
                                                className={`max-w-[80%] sm:max-w-md ${isCustomer ? "text-right" : ""
                                                    }`}
                                            >
                                                <div
                                                    className={`inline-block px-4 py-3 rounded-xl text-sm ${isCustomer
                                                            ? "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground"
                                                            : sender === "user"
                                                                ? "bg-accent text-accent-foreground"
                                                                : "bg-secondary text-foreground"
                                                        }`}
                                                >
                                                    <p className="whitespace-pre-wrap break-words">
                                                        {message.content}
                                                    </p>
                                                </div>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {sender === "ai"
                                                        ? t("sender.aiWithSeparator")
                                                        : sender === "user"
                                                            ? t("sender.youWithSeparator")
                                                            : ""}
                                                    {formatMessageTime(message.createdAt, locale)}
                                                </p>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>

                            {/* Input */}
                            <div className="p-4 border-t border-border">
                                <div className="flex items-center gap-3">
                                    <div className="flex-1 relative">
                                        <Input
                                            placeholder={
                                                aiEnabled
                                                    ? t("input.takeOverPlaceholder")
                                                    : t("input.responsePlaceholder")
                                            }
                                            value={newMessage}
                                            onChange={(e) => setNewMessage(e.target.value)}
                                            onKeyDown={(e) =>
                                                e.key === "Enter" &&
                                                !e.shiftKey &&
                                                handleSendMessage()
                                            }
                                            className="pr-12 h-11"
                                            disabled={isSending}
                                        />
                                    </div>
                                    <Button
                                        size="icon"
                                        className="h-11 w-11 bg-gradient-to-r from-primary to-accent hover:opacity-90"
                                        onClick={handleSendMessage}
                                        disabled={!newMessage.trim() || isSending}
                                    >
                                        <Send size={18} />
                                    </Button>
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">
                                    {aiEnabled
                                        ? t("input.aiEnabledHelp")
                                        : t("input.manualHelp")}
                                </p>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center">
                            <p className="text-muted-foreground">{t("empty.selectConversation")}</p>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
