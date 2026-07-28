import type { ActionResult } from "@/types/actions";
import type { ApiDaySchedule } from "@/types/availability";

export interface ProviderPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ProviderBusinessOption {
  id: string;
  name: string;
  businessId: string;
  businessName: string;
  timezone: string;
  currency: string;
  memberId: string;
  memberRole: string;
  providerDisplayName: string;
  isBookableProvider: boolean;
  serviceCount: number;
  status: string;
  joinedAt?: string;
  upcomingBookingsCount: number;
  accentClass?: string;
  roleLabel?: string;
  summaryLine?: string;
  headline?: string;
}

export interface ProviderDashboardOverviewResponse {
  business: {
    id: string;
    name: string;
    timezone: string;
    currency: string;
  };
  provider: {
    memberId: string;
    displayName: string;
  };
  stats: {
    appointmentsToday: number;
    completedRevenueToday: number;
    projectedRevenueToday: number;
    openSlotsToday: number;
    guestCount: number;
    providerWaitlistCount: number;
    unassignedEligibleWaitlistCount: number;
  };
  todayCalendar: {
    businessHours: {
      open: string;
      close: string;
      enabled: boolean;
    };
    providerAvailability: {
      startTime: string;
      endTime: string;
      breaks: Array<{
        startTime?: string;
        endTime?: string;
      }>;
    };
    bookings: Array<{
      bookingId: string;
      customerName: string;
      serviceName: string;
      status: string;
      startAt: string;
      endAt: string;
      amount: number;
    }>;
    openBlocks: Array<{
      startAt: string;
      endAt: string;
    }>;
    closedBlocks: Array<{
      startAt: string;
      endAt: string;
    }>;
  };
}

export type ProviderOverviewResponse = ProviderDashboardOverviewResponse;

export interface ProviderShellProfile {
  id: string;
  name: string;
  email: string;
  mobileNumber?: string;
  initials: string;
}

export interface ProviderShellData {
  profile: ProviderShellProfile;
  businesses: ProviderBusinessOption[];
  selectedBusinessId: string;
  selectedBusiness: ProviderBusinessOption;
}

export interface ProviderOverviewPageData extends ProviderShellData {
  overview: ProviderOverviewResponse;
}

export interface ProviderBookingsSummaryResponse {
  stats: {
    completed: number;
    confirmedUpcoming: number;
    cancelled: number;
    waitlist: number;
  };
  revenue: {
    completed: number;
    projected: number;
  };
  days: Array<{
    date: string;
    confirmedCount: number;
    completedCount: number;
    expectedRevenue: number;
  }>;
}

export interface ProviderBookingItem {
  id: string;
  customer: {
    id: string;
    name: string;
    mobile_number: string | null;
    email: string | null;
  };
  service: {
    id: string;
    name: string;
    durationMins: number;
  };
  status: string;
  paymentStatus: string;
  amount: number;
  currency: string;
  source: string;
  startAt: string;
  endAt: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  notes: string | null;
}

export interface ProviderBookingListResponse {
  data: ProviderBookingItem[];
  pagination: ProviderPagination;
}

export interface ProviderWaitlistSummaryResponse {
  stats: {
    assignedWaiting: number;
    eligibleUnassigned: number;
    todayQueue: number;
    expectedRevenue: number;
  };
}

export interface ProviderWaitlistItem {
  id: string;
  customer: {
    id: string;
    name: string;
    mobile_number: string | null;
    email: string | null;
  };
  service: {
    id: string;
    name: string;
    price: number;
    durationMins: number;
  };
  provider: {
    id: string | null;
    name: string | null;
  };
  assignmentScope: "assigned" | "eligible_unassigned" | "all_relevant" | string;
  preferredDate: string | null;
  preferredTimeRanges: string[];
  note: string | null;
  order: number;
  status: string;
  createdAt: string | null;
}

export interface ProviderWaitlistListResponse {
  data: ProviderWaitlistItem[];
  pagination: ProviderPagination;
}

export interface ProviderScheduleMetric {
  label: string;
  value: string;
  note?: string;
  tone?: "blue" | "green" | "amber" | "violet" | "rose" | "cyan";
}

export interface ProviderSchedulePlannerDay {
  key: string;
  label: string;
  full: string;
  date: string;
  dayNumber: number;
  occupancy: string;
  revenue: string;
  dateValue: string;
}

export interface ProviderSchedulePlannerEvent {
  id: string;
  bookingId?: string;
  dayKey: string;
  start: string;
  durationMinutes: number;
  title: string;
  subtitle: string;
  meta: string;
  status: "confirmed" | "in_progress" | "completed" | "holding" | "personal";
}

export interface ProviderScheduleTimelineItem {
  id: string;
  customerName: string;
  serviceName: string;
  status: string;
  paymentStatus: string;
  amountLabel: string;
  startAt: string;
  endAt: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
}

export interface ProviderSchedulePageData {
  businessName: string;
  providerName: string;
  timezone: string;
  currency: string;
  businessHoursLabel: string;
  availabilityLabel: string;
  metrics: ProviderScheduleMetric[];
  summary: ProviderBookingsSummaryResponse;
  plannerDays: ProviderSchedulePlannerDay[];
  plannerEvents: ProviderSchedulePlannerEvent[];
  selectedDayKey: string;
  selectedDayOpenBlocks: Array<{
    startAt: string;
    endAt: string;
  }>;
  selectedDayClosedBlocks: Array<{
    startAt: string;
    endAt: string;
  }>;
  timeline: ProviderScheduleTimelineItem[];
  warning?: string;
}

export interface ProviderWaitlistMetric {
  label: string;
  value: string;
  note?: string;
  tone?: "blue" | "green" | "amber" | "violet" | "rose" | "cyan";
}

export interface ProviderWaitlistViewItem {
  id: string;
  guestName: string;
  serviceName: string;
  servicePriceLabel: string;
  requestedWindow: string;
  preferredDateLabel: string;
  assignmentScopeLabel: string;
  providerLabel: string;
  status: string;
  note: string;
  createdAtLabel: string;
}

export interface ProviderWaitlistPageData {
  businessName: string;
  providerName: string;
  currency: string;
  metrics: ProviderWaitlistMetric[];
  strongestMatch: ProviderWaitlistViewItem | null;
  items: ProviderWaitlistViewItem[];
  pagination?: ProviderPagination;
  warning?: string;
}

export interface ProviderAvailabilityResponse {
  businessHours?: ApiDaySchedule[];
  providerAvailability?: ApiDaySchedule[];
  weekly?: ApiDaySchedule[];
}

export interface ProviderAvailabilityDay {
  key: string;
  label: string;
  shortLabel: string;
  enabled: boolean;
  open: string;
  close: string;
  breaks: Array<{
    id: string;
    label: string;
    start: string;
    end: string;
  }>;
}

export interface ProviderAvailabilityMetric {
  label: string;
  value: string;
  note?: string;
  tone?: "blue" | "green" | "amber" | "violet" | "rose" | "cyan";
}

export interface ProviderAvailabilityPageData {
  businessName: string;
  providerName: string;
  timezone: string;
  currency: string;
  businessHours: ProviderAvailabilityDay[];
  providerAvailability: ProviderAvailabilityDay[];
  metrics: ProviderAvailabilityMetric[];
  warning?: string;
}

export interface ProviderGuestsSummaryResponse {
  stats?: {
    totalGuests?: number;
    repeatGuests?: number;
    likelyReturning?: number;
    lifetimeValue?: number;
  };
}

export interface ProviderGuestItem {
  id: string;
  name: string;
  email?: string | null;
  mobile_number?: string | null;
  totalBookings?: number;
  completedBookings?: number;
  cancelledBookings?: number;
  actualRevenueGenerated?: number;
  expectedRevenueGenerated?: number;
  lastBookingAt?: string | null;
  lastConversationAt?: string | null;
  createdAt?: string | null;
  business?: {
    id: string;
    name: string;
    status?: string;
  } | null;
}

export interface ProviderGuestListResponse {
  data: ProviderGuestItem[];
  pagination?: ProviderPagination;
}

export interface ProviderGuestMetric {
  label: string;
  value: string;
  note?: string;
  tone?: "blue" | "green" | "amber" | "violet" | "rose" | "cyan";
}

export interface ProviderGuestViewItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  revenueLabel: string;
  expectedRevenueLabel: string;
  lastBookingLabel: string;
  lastSeenLabel: string;
}

export interface ProviderGuestsPageData {
  businessName: string;
  providerName: string;
  currency: string;
  metrics: ProviderGuestMetric[];
  guests: ProviderGuestViewItem[];
  pagination?: ProviderPagination;
  warning?: string;
}

export interface ProviderServiceItem {
  id: string;
  name: string;
  durationMinutes?: number;
  durationMins?: number;
  price?: number;
  priceCents?: number;
  currency?: string;
  isAssigned?: boolean;
  enabled?: boolean;
  assigned?: boolean;
  demandLabel?: string | null;
}

export interface ProviderServicesResponse {
  assignedServices?: ProviderServiceItem[];
  allBusinessServices?: ProviderServiceItem[];
  stats?: {
    assignedCount?: number;
    activeAssignedCount?: number;
    topDemandServiceName?: string | null;
    highestTicketAmount?: number;
  };
}

export interface ProviderServicesUpdateResponse {
  assignedServiceIds?: string[];
  assignedServices?: ProviderServiceItem[];
}

export interface ProviderServiceMetric {
  label: string;
  value: string;
  note?: string;
  tone?: "blue" | "green" | "amber" | "violet" | "rose" | "cyan";
}

export interface ProviderServiceViewItem {
  id: string;
  name: string;
  durationLabel: string;
  priceLabel: string;
  assigned: boolean;
  demandLabel: string;
}

export interface ProviderServicesPageData {
  businessName: string;
  providerName: string;
  currency: string;
  metrics: ProviderServiceMetric[];
  services: ProviderServiceViewItem[];
  warning?: string;
}

export type ProviderActionResult<T> = ActionResult<T>;
