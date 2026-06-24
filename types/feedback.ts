export type FeedbackSource =
  | "mira_followup"
  | "qr_code"
  | "manual_link"
  | "public_link"
  | "dashboard";

export type CustomerBookingExperience = "great" | "okay" | "confusing";
export type FeedbackYesMostlyNo = "yes" | "mostly" | "no";
export type FeedbackYesMaybeNo = "yes" | "maybe" | "no";

export type ProviderLikelihoodOfUse =
  | "definitely_use"
  | "like_needs_small_improvements"
  | "interested_not_convinced"
  | "unsure"
  | "would_not_use";

export type ProviderMiraClarity = "yes" | "mostly" | "sometimes_confusing";

export interface FeedbackAttachment {
  _id?: string;
  filename?: string;
  originalName?: string;
  mimetype?: string;
  size?: number;
  path?: string;
  url?: string;
  uploadedAt?: string;
  [key: string]: unknown;
}

export interface CustomerFeedbackTokenValidation {
  valid: boolean;
  source: FeedbackSource;
  businessSpecific?: boolean;
  customerSpecific?: boolean;
  completedBookingFlows?: number;
}

export interface ProviderFeedbackTokenValidation {
  valid: boolean;
  source: FeedbackSource;
  businessSpecific?: boolean;
  providerSpecific?: boolean;
}

export interface ApiCustomerFeedback {
  _id: string;
  business?: string | Record<string, unknown>;
  customer?: string | Record<string, unknown>;
  conversation?: string | Record<string, unknown>;
  source: FeedbackSource;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  email?: string;
  bookingExperience: CustomerBookingExperience;
  understoodRequest?: FeedbackYesMostlyNo;
  wouldUseAgain?: FeedbackYesMaybeNo;
  likedMost?: string;
  confusingOrNeedsImprovement?: string;
  completedBookingFlows?: number;
  attachments?: FeedbackAttachment[];
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface ApiProviderFeedback {
  _id: string;
  business?: string | Record<string, unknown>;
  providerUser?: string | Record<string, unknown>;
  providerMember?: string | Record<string, unknown>;
  source: FeedbackSource;
  firstName?: string;
  lastName?: string;
  shopName?: string;
  instagram?: string;
  city?: string;
  phoneNumber?: string;
  email?: string;
  likelihoodOfUse: ProviderLikelihoodOfUse;
  savesTime?: FeedbackYesMaybeNo;
  miraClarity?: ProviderMiraClarity;
  bookingAccuracy?: FeedbackYesMostlyNo;
  wouldPay?: FeedbackYesMaybeNo;
  likedMost?: string;
  confusingOrNeedsImprovement?: string;
  oneThingForYes?: string;
  completedBookingFlows?: number;
  attachments?: FeedbackAttachment[];
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}
