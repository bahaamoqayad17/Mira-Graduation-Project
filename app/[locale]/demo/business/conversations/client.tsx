"use client";

import { useMemo, useState, useCallback } from "react";
import ConversationsClient from "@/app/[locale]/dashboard/conversations/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoBusinessConversations } from "@/lib/demo/live-adapters";
import type { ApiConversation, ApiMessage } from "@/types/conversation";

export default function DemoBusinessConversationsClient() {
  const { session, hydrated, updateSession } = useDemoStore();
  const [aiDisabledById, setAiDisabledById] = useState<Record<string, boolean>>({});

  const conversations = useMemo(() => {
    if (!hydrated || !session) return [];
    return getDemoBusinessConversations(session.business).map((conversation) => ({
      ...conversation,
      disable_ai_agent:
        aiDisabledById[conversation._id] ?? conversation.disable_ai_agent,
    }));
  }, [aiDisabledById, hydrated, session]);

  const handleToggleAi = useCallback(
    async (conversationId: string, currentConversation: ApiConversation) => {
      const nextValue = !currentConversation.disable_ai_agent;
      setAiDisabledById((current) => ({
        ...current,
        [conversationId]: nextValue,
      }));

      return { disable_ai_agent: nextValue };
    },
    [],
  );

  const handleSendMessage = useCallback(
    async (
      conversationId: string,
      message: {
        content: string;
        direction: "outbound";
        sender: { kind: "user"; label: string };
      },
      currentConversation: ApiConversation,
    ) => {
      const now = new Date().toISOString();
      updateSession((current) => ({
        ...current,
        business: {
          ...current.business,
          conversations: current.business.conversations.map((conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  lastMessagePreview: message.content,
                  lastMessageAt: now,
                  unreadCount: 0,
                }
              : conversation,
          ),
        },
      }));

      const nextMessage: ApiMessage = {
        _id: `${conversationId}-outbound-${Date.now()}`,
        conversation: conversationId,
        direction: "outbound",
        sender: message.sender,
        content: message.content,
        createdAt: now,
        updatedAt: now,
      };

      return {
        ...currentConversation,
        messages: [...(currentConversation.messages ?? []), nextMessage],
        lastMessagePreview: message.content,
        lastMessageAt: now,
      };
    },
    [updateSession],
  );

  if (!hydrated || !session) {
    return <div className="h-[calc(100vh-8rem)] rounded-xl border border-border bg-card/40" />;
  }

  return (
    <ConversationsClient
      data={conversations}
      onToggleAi={handleToggleAi}
      onSendMessage={handleSendMessage}
      disableFeedbackLink
    />
  );
}
