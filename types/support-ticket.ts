import type { FeedbackAttachment } from "@/types/feedback";

export type SupportTicketReportedByType =
  | "business"
  | "provider"
  | "internal"
  | "unknown";

export type SupportTicketIssueType =
  | "wrong_service"
  | "wrong_time"
  | "wrong_provider"
  | "bad_response"
  | "booking_failed"
  | "payment_issue"
  | "calendar_sync"
  | "dashboard_issue"
  | "other";

export type SupportTicketSeverity = "low" | "medium" | "high" | "critical";
export type SupportTicketStatus = "open" | "reviewing" | "resolved" | "closed";
export type SupportTicketSenderType =
  | "business"
  | "provider"
  | "support"
  | "system"
  | "unknown";

export interface SupportTicketPerson {
  _id?: string;
  name?: string;
  email?: string;
  mobile_number?: string;
  [key: string]: unknown;
}

export interface ApiSupportTicketMessage {
  _id: string;
  ticket?: string;
  business?: string;
  senderType: SupportTicketSenderType;
  senderUser?: string | SupportTicketPerson;
  senderCustomer?: string | SupportTicketPerson;
  senderMember?: string | SupportTicketPerson;
  message: string;
  isInternal?: boolean;
  attachments?: FeedbackAttachment[];
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface ApiSupportTicket {
  _id: string;
  business?: string | Record<string, unknown>;
  customer?: string | Record<string, unknown>;
  conversation?: string | Record<string, unknown>;
  reportedByType?: SupportTicketReportedByType;
  reportedByUser?: string | SupportTicketPerson;
  reportedByMember?: string | SupportTicketPerson;
  reporterUser?: string | SupportTicketPerson;
  reporterMember?: string | SupportTicketPerson;
  title: string;
  description: string;
  issueType?: SupportTicketIssueType;
  severity?: SupportTicketSeverity;
  status?: SupportTicketStatus;
  tags?: string[];
  sourcePage?: string;
  context?: Record<string, unknown>;
  messages?: ApiSupportTicketMessage[];
  attachments?: FeedbackAttachment[];
  lastMessageAt?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export type CreateSupportTicketInput = {
  customer?: string;
  conversation?: string;
  reportedByType?: SupportTicketReportedByType;
  title: string;
  description: string;
  issueType?: SupportTicketIssueType;
  severity?: SupportTicketSeverity;
  tags?: string[];
  sourcePage?: string;
  context?: Record<string, unknown>;
};

export type UpdateSupportTicketInput = {
  severity?: SupportTicketSeverity;
  issueType?: SupportTicketIssueType;
  status?: SupportTicketStatus;
  title?: string;
  description?: string;
  tags?: string[];
  sourcePage?: string;
  context?: Record<string, unknown>;
};
