export type ProviderRouteKey =
  | "overview"
  | "schedule"
  | "waitlist"
  | "conversations"
  | "guests"
  | "customers"
  | "recovery"
  | "services"
  | "availability"
  | "performance"
  | "earnings"
  | "development"
  | "progression"
  | "notifications"
  | "businesses"
  | "profile"
  | "settings"
  | "help";

export type ProviderBusiness = {
  id: string;
  name: string;
  location: string;
  roleLabel: string;
  accentClass: string;
  twilioNumber: string;
  todayOccupancy: string;
  todayRevenue: string;
  monthlyRevenue: string;
  pendingPayout: string;
  responseRate: string;
  assignedServices: string[];
  headline: string;
  weeklyFocus: string;
};

export type ProviderProfile = {
  id: string;
  name: string;
  email: string;
  mobileNumber: string;
  title: string;
  bio: string;
  initials: string;
};

export type ProviderBooking = {
  id: string;
  customer: string;
  service: string;
  time: string;
  duration: string;
  status: "confirmed" | "in_progress" | "completed" | "holding";
  amount: string;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
};

export type ProviderConversation = {
  id: string;
  customer: string;
  channel: "SMS" | "WhatsApp";
  topic: string;
  lastMessage: string;
  time: string;
  status: "waiting" | "resolved" | "booked";
};

export type ProviderConversationMessage = {
  id: string;
  sender: "guest" | "mira" | "provider";
  body: string;
  time: string;
};

export type ProviderCustomer = {
  id: string;
  name: string;
  lastVisit: string;
  nextVisit: string;
  preferredService: string;
  value: string;
  note: string;
};

export type ProviderService = {
  id: string;
  name: string;
  duration: string;
  price: string;
  demand: string;
  enabled: boolean;
};

export type ProviderNotificationItem = {
  id: string;
  title: string;
  body: string;
  time: string;
  priority: "low" | "medium" | "high";
};

export type ProviderWaitlistEntry = {
  id: string;
  guest: string;
  requestedWindow: string;
  preferredService: string;
  fitScore: string;
  status: "ready" | "contacted" | "holding" | "converted";
  lastAction: string;
  opportunityValue: string;
  note: string;
};

export type ProviderLayoutData = {
  profile: ProviderProfile;
  businesses: ProviderBusiness[];
  selectedBusinessId: string;
  selectedBusiness: ProviderBusiness;
};

export type ProviderPageData = ProviderLayoutData & {
  bookings: ProviderBooking[];
  conversations: ProviderConversation[];
  customers: ProviderCustomer[];
  services: ProviderService[];
  notifications: ProviderNotificationItem[];
  waitlist: ProviderWaitlistEntry[];
  schedule: typeof providerScheduleTemplates;
  performanceHighlights: typeof providerPerformanceHighlights;
};

export const providerProfile: ProviderProfile = {
  id: "provider_lucien",
  name: "Lucien Faber",
  email: "lucien@mira.ai",
  mobileNumber: "+1 (848) 266 - 5994",
  title: "Lead Provider",
  bio: "Focused on premium client experience, fast chair turnover, and keeping every guest interaction personal.",
  initials: "LF",
};

export const providerBusinesses: ProviderBusiness[] = [
  {
    id: "biz_soho",
    name: "Lucien Faber Soho",
    location: "SoHo, New York",
    roleLabel: "Primary seat",
    accentClass: "from-cyan-500/20 to-sky-500/10",
    twilioNumber: "+1 (848) 266 - 5994",
    todayOccupancy: "84%",
    todayRevenue: "$770",
    monthlyRevenue: "$11,420",
    pendingPayout: "$2,140",
    responseRate: "97%",
    assignedServices: [
      "Haircut",
      "Haircut + Beard",
      "Beard Cleanup",
      "Hot Towel Finish",
    ],
    headline: "Strong Friday demand with two waitlist opportunities still open.",
    weeklyFocus: "Convert afternoon waitlist requests into same-day fills.",
  },
  {
    id: "biz_brooklyn",
    name: "Atelier Fade Brooklyn",
    location: "Williamsburg, Brooklyn",
    roleLabel: "Guest provider",
    accentClass: "from-violet-500/20 to-fuchsia-500/10",
    twilioNumber: "+1 (848) 266 - 5994",
    todayOccupancy: "71%",
    todayRevenue: "$520",
    monthlyRevenue: "$8,960",
    pendingPayout: "$1,680",
    responseRate: "93%",
    assignedServices: [
      "Scissor Cut",
      "Haircut + Beard",
      "Kids Cut",
    ],
    headline: "Weekend demand is rising. Saturday afternoon is nearly full.",
    weeklyFocus: "Push repeat guests toward the higher-value haircut + beard slot.",
  },
  {
    id: "biz_jersey",
    name: "Studio Meridian Jersey",
    location: "Jersey City",
    roleLabel: "Part-time seat",
    accentClass: "from-emerald-500/20 to-teal-500/10",
    twilioNumber: "+1 (848) 266 - 5994",
    todayOccupancy: "63%",
    todayRevenue: "$380",
    monthlyRevenue: "$6,430",
    pendingPayout: "$940",
    responseRate: "91%",
    assignedServices: ["Haircut", "Buzz Cut", "Beard Shape Up"],
    headline: "Lighter weekday traffic. Best chance to recover revenue is after 4 PM.",
    weeklyFocus: "Tighten late-day availability and improve rebooking rate.",
  },
];

const bookingsByBusiness: Record<string, ProviderBooking[]> = {
  biz_soho: [
    {
      id: "b1",
      customer: "Marcus Rojas",
      service: "Haircut + Beard",
      time: "9:00 AM",
      duration: "60 min",
      status: "completed",
      amount: "$75",
      checkedInAt: "2026-07-14T09:02:00.000Z",
      checkedOutAt: "2026-07-14T10:03:00.000Z",
    },
    {
      id: "b2",
      customer: "James Cole",
      service: "Haircut",
      time: "10:30 AM",
      duration: "45 min",
      status: "completed",
      amount: "$50",
      checkedInAt: "2026-07-14T10:32:00.000Z",
      checkedOutAt: "2026-07-14T11:16:00.000Z",
    },
    {
      id: "b3",
      customer: "Sarah Lopez",
      service: "Haircut + Beard",
      time: "2:00 PM",
      duration: "60 min",
      status: "holding",
      amount: "$75",
    },
    {
      id: "b4",
      customer: "Daniel Cruz",
      service: "Haircut",
      time: "3:30 PM",
      duration: "45 min",
      status: "confirmed",
      amount: "$50",
    },
    {
      id: "b5",
      customer: "Owen Price",
      service: "Hot Towel Finish",
      time: "5:00 PM",
      duration: "30 min",
      status: "confirmed",
      amount: "$35",
    },
  ],
  biz_brooklyn: [
    {
      id: "b6",
      customer: "Nico Alvarez",
      service: "Scissor Cut",
      time: "11:00 AM",
      duration: "60 min",
      status: "completed",
      amount: "$68",
      checkedInAt: "2026-07-14T11:01:00.000Z",
      checkedOutAt: "2026-07-14T12:02:00.000Z",
    },
    {
      id: "b7",
      customer: "Avery Kim",
      service: "Haircut + Beard",
      time: "1:30 PM",
      duration: "60 min",
      status: "confirmed",
      amount: "$78",
    },
    {
      id: "b8",
      customer: "Leo Morgan",
      service: "Kids Cut",
      time: "4:00 PM",
      duration: "30 min",
      status: "confirmed",
      amount: "$35",
    },
  ],
  biz_jersey: [
    {
      id: "b9",
      customer: "Ben Harris",
      service: "Haircut",
      time: "10:00 AM",
      duration: "45 min",
      status: "in_progress",
      amount: "$48",
      checkedInAt: "2026-07-14T10:01:00.000Z",
      checkedOutAt: null,
    },
    {
      id: "b10",
      customer: "Corey Miles",
      service: "Buzz Cut",
      time: "12:00 PM",
      duration: "30 min",
      status: "confirmed",
      amount: "$30",
    },
  ],
};

const conversationsByBusiness: Record<string, ProviderConversation[]> = {
  biz_soho: [
    {
      id: "c1",
      customer: "Sarah Lopez",
      channel: "SMS",
      topic: "Earlier appointment",
      lastMessage: "11 works. Book me.",
      time: "2 min ago",
      status: "booked",
    },
    {
      id: "c2",
      customer: "Marcus Rojas",
      channel: "SMS",
      topic: "Usual Friday slot",
      lastMessage: "5 PM is perfect for me.",
      time: "18 min ago",
      status: "resolved",
    },
    {
      id: "c3",
      customer: "Elena Torres",
      channel: "WhatsApp",
      topic: "Service question",
      lastMessage: "Do you still have time for beard only?",
      time: "42 min ago",
      status: "waiting",
    },
  ],
  biz_brooklyn: [
    {
      id: "c4",
      customer: "Avery Kim",
      channel: "SMS",
      topic: "Late arrival",
      lastMessage: "Running ten minutes behind.",
      time: "7 min ago",
      status: "waiting",
    },
    {
      id: "c5",
      customer: "Leo Morgan",
      channel: "SMS",
      topic: "Kids cut booking",
      lastMessage: "Booked for 4 PM tomorrow.",
      time: "28 min ago",
      status: "booked",
    },
  ],
  biz_jersey: [
    {
      id: "c6",
      customer: "Corey Miles",
      channel: "SMS",
      topic: "Confirm tomorrow",
      lastMessage: "Yes, keep me in for noon.",
      time: "12 min ago",
      status: "resolved",
    },
  ],
};

const conversationThreadsById: Record<string, ProviderConversationMessage[]> = {
  c1: [
    { id: "m1", sender: "mira", body: "We found an earlier opening for you today.", time: "1:48 PM" },
    { id: "m2", sender: "guest", body: "What time is open?", time: "1:49 PM" },
    { id: "m3", sender: "mira", body: "I can hold 2:00 PM for your usual haircut and beard.", time: "1:49 PM" },
    { id: "m4", sender: "guest", body: "11 works. Book me.", time: "1:50 PM" },
  ],
  c2: [
    { id: "m5", sender: "guest", body: "Anything after work on Friday?", time: "11:18 AM" },
    { id: "m6", sender: "mira", body: "I have 5:00 PM and 6:15 PM open for your usual service.", time: "11:19 AM" },
    { id: "m7", sender: "guest", body: "5 PM is perfect for me.", time: "11:20 AM" },
  ],
  c3: [
    { id: "m8", sender: "guest", body: "Do you still have time for beard only?", time: "10:44 AM" },
    { id: "m9", sender: "mira", body: "I can help with that. I’m checking the latest availability now.", time: "10:45 AM" },
  ],
  c4: [
    { id: "m10", sender: "guest", body: "Running ten minutes behind.", time: "12:53 PM" },
    { id: "m11", sender: "mira", body: "Thanks for the heads up. I’ll note the delay for the provider.", time: "12:54 PM" },
  ],
  c5: [
    { id: "m12", sender: "guest", body: "Need a kids cut tomorrow afternoon.", time: "9:14 AM" },
    { id: "m13", sender: "mira", body: "Booked for 4 PM tomorrow.", time: "9:16 AM" },
  ],
  c6: [
    { id: "m14", sender: "guest", body: "Yes, keep me in for noon.", time: "8:38 AM" },
    { id: "m15", sender: "mira", body: "Perfect. You’re confirmed for 12:00 PM.", time: "8:39 AM" },
  ],
};

const customersByBusiness: Record<string, ProviderCustomer[]> = {
  biz_soho: [
    {
      id: "u1",
      name: "Marcus Rojas",
      lastVisit: "3 days ago",
      nextVisit: "Friday, 5:00 PM",
      preferredService: "Haircut + Beard",
      value: "$540",
      note: "Prefers late Friday slots after 2 PM.",
    },
    {
      id: "u2",
      name: "Sarah Lopez",
      lastVisit: "2 weeks ago",
      nextVisit: "Pending waitlist",
      preferredService: "Haircut + Beard",
      value: "$225",
      note: "Open to earlier openings if texted directly.",
    },
    {
      id: "u3",
      name: "Daniel Cruz",
      lastVisit: "1 month ago",
      nextVisit: "Today, 3:30 PM",
      preferredService: "Haircut",
      value: "$180",
      note: "Usually rebooks before leaving the chair.",
    },
  ],
  biz_brooklyn: [
    {
      id: "u4",
      name: "Avery Kim",
      lastVisit: "Last week",
      nextVisit: "Today, 1:30 PM",
      preferredService: "Haircut + Beard",
      value: "$312",
      note: "Likes reminder texts 2 hours before arrival.",
    },
    {
      id: "u5",
      name: "Leo Morgan",
      lastVisit: "2 months ago",
      nextVisit: "Tomorrow, 4:00 PM",
      preferredService: "Kids Cut",
      value: "$70",
      note: "Usually books two children back-to-back.",
    },
  ],
  biz_jersey: [
    {
      id: "u6",
      name: "Ben Harris",
      lastVisit: "Today",
      nextVisit: "Not scheduled",
      preferredService: "Haircut",
      value: "$144",
      note: "Open to trying premium add-ons next visit.",
    },
  ],
};

const notificationsByBusiness: Record<string, ProviderNotificationItem[]> = {
  biz_soho: [
    {
      id: "n1",
      title: "Waitlist match found",
      body: "Sarah Lopez is a strong fit for the 2:00 PM opening.",
      time: "Now",
      priority: "high",
    },
    {
      id: "n2",
      title: "Two guests still need replies",
      body: "A fast response could fill your last evening slot.",
      time: "14 min ago",
      priority: "medium",
    },
    {
      id: "n3",
      title: "Provider payout updated",
      body: "Today’s completed bookings moved $160 into pending earnings.",
      time: "1 hour ago",
      priority: "low",
    },
  ],
  biz_brooklyn: [
    {
      id: "n4",
      title: "Saturday nearly full",
      body: "You have one premium slot left after 3 PM.",
      time: "22 min ago",
      priority: "medium",
    },
  ],
  biz_jersey: [
    {
      id: "n5",
      title: "Late-day demand opportunity",
      body: "Open availability after 4 PM can be promoted to repeat clients.",
      time: "36 min ago",
      priority: "low",
    },
  ],
};

const waitlistByBusiness: Record<string, ProviderWaitlistEntry[]> = {
  biz_soho: [
    {
      id: "w1",
      guest: "Sarah Lopez",
      requestedWindow: "Friday after 2:00 PM",
      preferredService: "Haircut + Beard",
      fitScore: "96%",
      status: "holding",
      lastAction: "MIRA is holding the 2:00 PM opening while confirmation is pending.",
      opportunityValue: "$75",
      note: "Best overall match based on time preference, provider preference, and response speed.",
    },
    {
      id: "w2",
      guest: "Mike Sutton",
      requestedWindow: "Any same-day opening before 6:00 PM",
      preferredService: "Haircut",
      fitScore: "88%",
      status: "ready",
      lastAction: "No outreach started yet.",
      opportunityValue: "$50",
      note: "Strong backup option if the premium opening is not claimed.",
    },
    {
      id: "w3",
      guest: "Jason Park",
      requestedWindow: "Late afternoon this week",
      preferredService: "Haircut + Beard",
      fitScore: "81%",
      status: "contacted",
      lastAction: "MIRA sent an earlier-opening offer 12 minutes ago.",
      opportunityValue: "$75",
      note: "Good service match, but slower reply behavior than Sarah.",
    },
    {
      id: "w4",
      guest: "Anthony Reed",
      requestedWindow: "Saturday after 11:00 AM",
      preferredService: "Hot Towel Finish",
      fitScore: "74%",
      status: "converted",
      lastAction: "Successfully moved into Saturday 11:30 AM.",
      opportunityValue: "$35",
      note: "Recent recovery success worth keeping visible to the provider.",
    },
  ],
  biz_brooklyn: [
    {
      id: "w5",
      guest: "Elena Torres",
      requestedWindow: "Tomorrow around noon",
      preferredService: "Scissor Cut",
      fitScore: "90%",
      status: "ready",
      lastAction: "Prepared for direct outreach if a noon slot opens.",
      opportunityValue: "$68",
      note: "High-confidence fit when midday availability changes.",
    },
    {
      id: "w6",
      guest: "Chris Morgan",
      requestedWindow: "Weekend afternoon",
      preferredService: "Kids Cut",
      fitScore: "77%",
      status: "contacted",
      lastAction: "MIRA sent a weekend-availability message earlier today.",
      opportunityValue: "$35",
      note: "Most useful for keeping lower-value gaps from staying empty.",
    },
  ],
  biz_jersey: [
    {
      id: "w7",
      guest: "Nina Brooks",
      requestedWindow: "After 4:00 PM this week",
      preferredService: "Haircut",
      fitScore: "84%",
      status: "ready",
      lastAction: "Waiting for the next late-day opening.",
      opportunityValue: "$48",
      note: "Ideal candidate for softer weekday demand windows.",
    },
  ],
};

export const providerScheduleTemplates = [
  { time: "9:00 AM", label: "Haircut + Beard", customer: "Marcus Rojas", status: "Booked" },
  { time: "10:30 AM", label: "Haircut", customer: "James Cole", status: "Booked" },
  { time: "12:00 PM", label: "Lunch break", customer: "Blocked", status: "Personal" },
  { time: "2:00 PM", label: "Open slot", customer: "Reserving for Sarah", status: "Holding" },
  { time: "3:30 PM", label: "Haircut", customer: "Daniel Cruz", status: "Booked" },
  { time: "5:00 PM", label: "Hot Towel Finish", customer: "Owen Price", status: "Booked" },
];

export const providerPerformanceHighlights = [
  { label: "Repeat guest rate", value: "38%" },
  { label: "Rebooking rate", value: "61%" },
  { label: "Average reply time", value: "11 min" },
  { label: "High-value service mix", value: "46%" },
];

export function getProviderBusiness(businessId?: string) {
  return (
    providerBusinesses.find((business) => business.id === businessId) ??
    providerBusinesses[0]
  );
}

export function getProviderBookings(businessId?: string) {
  const business = getProviderBusiness(businessId);
  return bookingsByBusiness[business.id] ?? [];
}

export function getProviderConversations(businessId?: string) {
  const business = getProviderBusiness(businessId);
  return conversationsByBusiness[business.id] ?? [];
}

export function getProviderCustomers(businessId?: string) {
  const business = getProviderBusiness(businessId);
  return customersByBusiness[business.id] ?? [];
}

export function getProviderServices(businessId?: string): ProviderService[] {
  const business = getProviderBusiness(businessId);
  return business.assignedServices.map((service, index) => ({
    id: `${business.id}-${index}`,
    name: service,
    duration: index % 2 === 0 ? "45 min" : "60 min",
    price:
      service === "Haircut + Beard"
        ? "$75"
        : service === "Hot Towel Finish"
          ? "$35"
          : service === "Kids Cut"
            ? "$35"
            : service === "Scissor Cut"
              ? "$68"
              : "$50",
    demand: index % 2 === 0 ? "High demand" : "Steady demand",
    enabled: true,
  }));
}

export function getProviderNotifications(businessId?: string) {
  const business = getProviderBusiness(businessId);
  return notificationsByBusiness[business.id] ?? [];
}

export function getProviderWaitlist(businessId?: string) {
  const business = getProviderBusiness(businessId);
  return waitlistByBusiness[business.id] ?? [];
}

export function getProviderConversationThread(conversationId?: string) {
  if (!conversationId) return [];
  return conversationThreadsById[conversationId] ?? [];
}
