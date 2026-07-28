export interface ApiBooking {
  _id: string;
  business: {
    _id: string;
    name: string;
  } | null;
  customer: {
    _id: string;
    name: string;
    mobile_number?: string;
    email?: string;
  } | null;
  service: {
    _id: string;
    name: string;
    durationMins: number;
    price: number;
  } | null;
  provider?: {
    _id: string;
    name: string;
    email?: string;
  };
  startAt: string; // ISO datetime
  endAt: string; // ISO datetime
  durationMins: number;
  status:
    | "pending"
    | "confirmed"
    | "in_progress"
    | "completed"
    | "cancelled"
    | "no_show";
  source?: "sms" | "dashboard" | "walk_in" | "ai";
  amount: number;
  currency?: string;
  paymentStatus?: "unpaid" | "paid" | "partial" | "refunded";
  notes?: string;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiProvider {
  _id: string;
  name: string;
  email?: string;
  available?: boolean;
  availableSlots?: number;
}

export interface ApiAvailabilityResponse {
  date: string;
  serviceId?: string;
  serviceIds?: string[];
  totalDuration: number;
  services: Array<{
    id: string;
    name: string;
    durationMins: number;
  }>;
  providerId?: string;
  slots: Array<{
    startTime: string; // "HH:MM" format
    endTime: string; // "HH:MM" format
    available: boolean;
    serviceSlots?: Array<{
      serviceId: string;
      serviceName: string;
      startTime: string;
      endTime: string;
      durationMins: number;
    }>;
  }>;
  businessHours: {
    open: string; // "HH:MM" format
    close: string; // "HH:MM" format
  };
}

export interface ApiProvidersResponse {
  providers: ApiProvider[];
  anyAvailable: boolean;
}

export interface AvailableSlot {
  startTime: string; // "HH:MM" format
  endTime: string; // "HH:MM" format
  available: boolean;
  serviceSlots?: Array<{
    serviceId: string;
    serviceName: string;
    startTime: string;
    endTime: string;
    durationMins: number;
  }>;
}

export interface BookingFormData {
  customerId: string;
  serviceId?: string;
  serviceIds?: string[];
  providerId?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (startTime)
  notes?: string;
}
