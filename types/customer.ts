export interface ApiCustomer {
    _id: string;
    business: {
        _id: string;
        name: string;
    };
    name: string;
    mobile_number: string;
    email: string;
    vip: boolean;
    tags: string[];
    preferences: string[];
    stripe: {
        customerId: string;
        defaultPaymentMethodId: string;
        brand: string;
        last4: string;
    };
    totalAmountSpent: number;
    lastVisit: string;
    totalVisits: number;
    bookings: unknown[];
    createdAt: string;
    updatedAt: string;
}
