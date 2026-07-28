"use client";

import DashboardFeedbackClient from "@/app/[locale]/dashboard/feedback/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import type { ApiCustomerFeedback, ApiProviderFeedback } from "@/types/feedback";

const customerFeedback: ApiCustomerFeedback[] = [
  {
    _id: "demo-customer-feedback-1",
    source: "public_link",
    firstName: "Alex",
    lastName: "Warren",
    phoneNumber: "+1 (917) 555-0101",
    email: "alex@demo.mira",
    bookingExperience: "great",
    wouldUseAgain: "yes",
    likedMost: "Fast replies and the reschedule was handled in one message.",
    attachments: [],
    createdAt: "2026-07-25T12:15:00.000Z",
  },
  {
    _id: "demo-customer-feedback-2",
    source: "qr_code",
    firstName: "Sophia",
    lastName: "Kim",
    phoneNumber: "+1 (917) 555-0104",
    email: "sophia@demo.mira",
    bookingExperience: "great",
    wouldUseAgain: "yes",
    likedMost: "The conversation felt personal and I knew exactly what was booked.",
    attachments: [],
    createdAt: "2026-07-24T16:45:00.000Z",
  },
];

const providerFeedback: ApiProviderFeedback[] = [
  {
    _id: "demo-provider-feedback-1",
    source: "public_link",
    firstName: "Lucien",
    lastName: "Faber",
    shopName: "Lucien Faber Studio",
    phoneNumber: "+1 (917) 555-0199",
    email: "lucien.demo@mira.ai",
    likelihoodOfUse: "definitely_use",
    wouldPay: "yes",
    likedMost: "It saved time during a packed afternoon and protected a premium booking.",
    createdAt: "2026-07-25T09:00:00.000Z",
  },
  {
    _id: "demo-provider-feedback-2",
    source: "public_link",
    firstName: "Nina",
    lastName: "Brooks",
    shopName: "Lucien Faber Studio",
    phoneNumber: "+1 (917) 555-0111",
    email: "nina@demo.mira",
    likelihoodOfUse: "like_needs_small_improvements",
    wouldPay: "maybe",
    likedMost: "Strong waitlist flow. Would love even more control over color consultations.",
    createdAt: "2026-07-23T15:30:00.000Z",
  },
];

export default function DemoBusinessFeedbackPage() {
  const { hydrated } = useDemoStore();

  if (!hydrated) {
    return <div className="h-96 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <DashboardFeedbackClient
      customerFeedback={customerFeedback}
      providerFeedback={providerFeedback}
      allowLinkActions={false}
    />
  );
}
