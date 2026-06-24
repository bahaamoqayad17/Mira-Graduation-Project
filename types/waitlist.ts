// ---------------------------------------------------------------------------
// API response shapes (GET /waitlist returns array of these)
// ---------------------------------------------------------------------------

export interface ApiWaitlistCustomer {
    _id: string;
    name?: string;
    mobile_number?: string;
    email?: string;
    [key: string]: unknown;
}

export interface ApiWaitlistService {
    _id: string;
    name?: string;
    price?: number;
    durationMins?: number;
    [key: string]: unknown;
}

export interface ApiWaitlistProvider {
    _id: string;
    name?: string;
    email?: string;
    [key: string]: unknown;
}

export type WaitlistStatus = "waiting" | "notified" | "booked" | "expired";

export interface ApiWaitlistEntry {
    _id: string;
    business: string;
    customer: ApiWaitlistCustomer;
    service: ApiWaitlistService;
    provider: ApiWaitlistProvider | null;
    preferredDate?: string;
    preferredTimeRanges?: string[];
    note?: string;
    order: number;
    status: WaitlistStatus;
    createdAt: string;
    updatedAt: string;
    [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Add to waitlist input (POST /waitlist)
// ---------------------------------------------------------------------------

export interface AddToWaitlistInput {
    /** Customer document _id. */
    customer: string;
    /** Service document _id. */
    service: string;
    /** Provider/Staff User _id. Optional. */
    provider?: string;
}
