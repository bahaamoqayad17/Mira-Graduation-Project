export interface ApiPaymentsResponse {
    payments: ApiPayment[];
    payouts: ApiPayout[];
    totalPayments: number;
    totalPayouts: number;
}

export interface ApiPayout {
    _id: string;
    business: {
        _id: string;
        name: string;
    };
    amount: number;
    status: string;
}

export interface ApiPayment {
    _id: string;
    business: {
        _id: string;
        name: string;
    };
    booking: {
        _id: string;
        service: {
            _id: string;
            name: string;
        };
        customer: {
            _id: string;
            name: string;
        };
        amount: number;
        status: string;
        type: string;
        method: string;
        date: string;
    };
    customer: {
        _id: string;
        name: string;
    };
    amount: number;
    status: string;
    type: string;
    method: string;
    date: string;
}