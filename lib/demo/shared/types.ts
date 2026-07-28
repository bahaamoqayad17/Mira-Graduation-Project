export type DemoCurrency = "USD";

export type DemoBookingStatus =
  | "confirmed"
  | "checked_in"
  | "completed"
  | "cancelled";

export type DemoConversationStatus = "open" | "waiting" | "resolved";

export type DemoWaitlistStatus = "active" | "matched" | "filled";

export interface DemoBusiness {
  id: string;
  name: string;
  timezone: string;
  currency: DemoCurrency;
  city: string;
}

export interface DemoProvider {
  id: string;
  name: string;
  roleLabel: string;
  specialties: string[];
}

export interface DemoService {
  id: string;
  name: string;
  durationMinutes: number;
  price: number;
  enabled?: boolean;
}

export interface DemoCustomer {
  id: string;
  name: string;
  phone: string;
  lastVisitAt: string;
  totalSpent: number;
  visits: number;
}

export interface DemoBooking {
  id: string;
  customerId: string;
  providerId: string;
  serviceId: string;
  startAt: string;
  endAt: string;
  status: DemoBookingStatus;
  price: number;
  source: "sms" | "manual" | "waitlist";
}

export interface DemoConversation {
  id: string;
  customerId: string;
  status: DemoConversationStatus;
  unreadCount: number;
  summary: string;
  lastMessagePreview: string;
  lastMessageAt: string;
}

export interface DemoWaitlistEntry {
  id: string;
  customerId: string;
  serviceId: string;
  preferredProviderId?: string;
  preferredDateLabel: string;
  preferredWindow: string;
  status: DemoWaitlistStatus;
  priority: 1 | 2 | 3;
}

export interface DemoRevenuePoint {
  label: string;
  revenue: number;
  bookings: number;
}

export interface DemoBusinessWorld {
  business: DemoBusiness;
  providers: DemoProvider[];
  services: DemoService[];
  customers: DemoCustomer[];
  bookings: DemoBooking[];
  conversations: DemoConversation[];
  waitlist: DemoWaitlistEntry[];
  revenue: DemoRevenuePoint[];
  setupStatus: {
    billing: boolean;
    availability: boolean;
    services: boolean;
    providers: boolean;
    phoneNumber: boolean;
  };
}

export interface DemoProviderWorld {
  activeBusinessId: string;
  businesses: Array<{
    businessId: string;
    businessName: string;
    timezone: string;
    currency: DemoCurrency;
    roleLabel: string;
  }>;
  provider: DemoProvider;
  services: DemoService[];
  customers: DemoCustomer[];
  bookings: DemoBooking[];
  waitlist: DemoWaitlistEntry[];
  earnings: DemoRevenuePoint[];
  availability: Array<{
    day: string;
    enabled: boolean;
    start: string;
    end: string;
  }>;
}
