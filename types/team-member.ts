// ---------------------------------------------------------------------------
// API response shapes (GET team-members returns array of these)
// ---------------------------------------------------------------------------

export interface ApiTeamMember {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
    mobile_number: string;
    [key: string]: unknown;
  };
  role: string;
  permissions?: string[];
  status?: string;
  business?: string;
  isBookableProvider?: boolean;
  providerDisplayName?: string;
  serviceIds?: string[];
  bookingPriority?: number;
  totalBookings?: number;
  totalRevenue?: number;
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Create / Update inputs
// ---------------------------------------------------------------------------

export type CreateTeamMemberInput = {
  name: string;
  email: string;
  mobile_number: string;
  role: string;
  permissions?: string[];
  isBookableProvider?: boolean;
  providerDisplayName?: string;
  serviceIds?: string[];
  bookingPriority?: number;
};

export type UpdateTeamMemberInput = {
  name?: string;
  email?: string;
  mobile_number?: string;
  role?: string;
  permissions?: string[];
  status?: string;
  isBookableProvider?: boolean;
  providerDisplayName?: string;
  serviceIds?: string[];
  bookingPriority?: number;
};

// ---------------------------------------------------------------------------
// Availability (API uses day names: sunday, monday, …)
// ---------------------------------------------------------------------------

export type TeamMemberAvailabilityBreak = {
  label: string;
  startTime: string;
  endTime: string;
};

export type TeamMemberAvailabilityDay = {
  day: string;
  enabled?: boolean;
  startTime: string;
  endTime: string;
  breaks?: TeamMemberAvailabilityBreak[];
};

export type UpdateTeamMemberAvailabilityInput = {
  weekly: TeamMemberAvailabilityDay[];
};

// API response for GET /team-members/:id/availability
export type ApiTeamMemberAvailability = {
  _id: string;
  provider: string;
  weekly: TeamMemberAvailabilityDay[];
  [key: string]: unknown;
} | null;
