"use client";

import { useMemo, useState } from "react";
import { Bot, MessageSquareMore, PhoneCall, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ProviderFeatureTile from "@/components/provider/ProviderFeatureTile";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import { getProviderConversationThread, type ProviderPageData } from "@/lib/provider/mock-data";

export default function Client({ data }: { data: ProviderPageData }) {
  const { selectedBusiness, conversations } = data;
  const [activeConversationId, setActiveConversationId] = useState(
    conversations[0]?.id ?? "",
  );
  const activeConversation = useMemo(
    () =>
      conversations.find((conversation) => conversation.id === activeConversationId) ??
      conversations[0],
    [activeConversationId, conversations],
  );
  const thread = getProviderConversationThread(activeConversation?.id);
  const waitingCount = conversations.filter((conversation) => conversation.status === "waiting").length;
  const bookedCount = conversations.filter((conversation) => conversation.status === "booked").length;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Conversations
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          The threads that affect your day
        </h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          Providers do not need a giant support inbox. They need the guest conversations
          that impact timing, bookings, arrivals, and real chair flow inside {selectedBusiness.name}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          {
            icon: MessageSquareMore,
            label: "Waiting now",
            value: `${waitingCount}`,
            note: "Threads that may still slow the day down",
            tone: "amber" as const,
          },
          {
            icon: PhoneCall,
            label: "Booked through thread",
            value: `${bookedCount}`,
            note: "Conversations already turned into protected appointments",
            tone: "green" as const,
          },
          {
            icon: UserRound,
            label: "Provider-needed view",
            value: "Only the important ones",
            note: "This page should stay tight and operational",
            tone: "violet" as const,
          },
        ].map((metric) => (
          <ProviderMetricCard
            key={metric.label}
            icon={metric.icon}
            label={metric.label}
            value={metric.value}
            note={metric.note}
            tone={metric.tone}
            valueClassName={metric.label === "Provider-needed view" ? "text-xl sm:text-2xl leading-snug" : undefined}
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Conversation list</CardTitle>
            <CardDescription>
              Sorted by what needs provider awareness first.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {conversations.map((conversation, index) => (
              <button
                key={conversation.id}
                type="button"
                onClick={() => setActiveConversationId(conversation.id)}
                className={`w-full rounded-lg border px-4 py-4 text-left transition-colors ${
                  conversation.id === activeConversation?.id || (index === 0 && !activeConversationId)
                    ? "border-primary/35 bg-primary/5"
                    : "border-border/70 bg-background/70"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{conversation.customer}</p>
                      <Badge variant="outline">{conversation.channel}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {conversation.topic}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm">{conversation.lastMessage}</p>
                  </div>
                  <div className="text-right text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    <p>{conversation.status}</p>
                    <p className="mt-2 normal-case tracking-normal">{conversation.time}</p>
                  </div>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-xl">
                    {activeConversation?.customer ?? "Conversation preview"}
                  </CardTitle>
                  <CardDescription>
                    {activeConversation?.topic ?? "Active thread preview"}
                  </CardDescription>
                </div>
                <Badge variant="outline" className="uppercase tracking-[0.18em]">
                  {activeConversation?.status ?? "idle"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {thread.map((message) => (
                <div
                  key={message.id}
                  className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                    message.sender === "guest"
                      ? "mr-auto bg-secondary text-secondary-foreground"
                      : message.sender === "provider"
                        ? "ml-auto bg-foreground text-background"
                        : "ml-auto bg-primary text-primary-foreground"
                  }`}
                >
                  <p className="text-sm leading-6">{message.body}</p>
                  <p
                    className={`mt-2 text-[11px] ${
                      message.sender === "guest"
                        ? "text-secondary-foreground/70"
                        : "text-primary-foreground/70"
                    }`}
                  >
                    {message.time}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
              <div>
                <CardTitle className="text-xl">Why this page matters</CardTitle>
                <CardDescription>
                  The provider should understand the conversation state fast.
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/provider/recovery">Open recovery</Link>
              </Button>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: MessageSquareMore,
                  title: "Booking context",
                  body: "Who the guest is and what the conversation is trying to solve.",
                },
                {
                  icon: Bot,
                  title: "MIRA handling",
                  body: "What MIRA already handled well and where a handoff may be needed.",
                },
                {
                  icon: PhoneCall,
                  title: "Arrival changes",
                  body: "Late arrivals, time shifts, and real day-of friction should stand out.",
                },
                {
                  icon: UserRound,
                  title: "Provider awareness",
                  body: "Enough detail to act without overwhelming the provider with admin noise.",
                },
              ].map((item) => (
                <ProviderFeatureTile
                  key={item.title}
                  icon={item.icon}
                  title={item.title}
                  body={item.body}
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Conversation outcome</CardTitle>
              <CardDescription>
                What the provider should do next with the active thread.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
                <p className="font-medium">Current state</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {activeConversation?.status === "waiting"
                    ? "This guest is still waiting on a meaningful resolution."
                    : activeConversation?.status === "booked"
                      ? "This thread already protected a booking and should feed the schedule."
                      : "This conversation is largely resolved and now acts as context."}
                </p>
              </div>
              <div className="rounded-lg border border-border/70 bg-background/70 px-4 py-4">
                <p className="font-medium">Recommended next move</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {activeConversation?.status === "waiting"
                    ? "Review the thread, confirm the correct service or timing, and keep the guest from drifting."
                    : activeConversation?.status === "booked"
                      ? "Let the conversation step back and keep the focus on the appointment itself."
                      : "Keep the context available, but do not turn a resolved thread into busywork."}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
