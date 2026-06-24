// ---------------------------------------------------------------------------
// API response shapes (GET /conversations returns array of these)
// ---------------------------------------------------------------------------

export interface ApiMessageSender {
    kind?: "customer" | "ai" | "user";
    ref?: string;
    label?: string;
}

export interface ApiMessage {
    _id: string;
    conversation: string;
    direction: "inbound" | "outbound";
    sender?: ApiMessageSender;
    content: string;
    createdAt: string;
    updatedAt: string;
    [key: string]: unknown;
}

export interface ApiConversationBusiness {
    _id: string;
    name?: string;
    [key: string]: unknown;
}

export interface ApiConversationCustomer {
    _id: string;
    name?: string;
    mobile_number?: string;
    email?: string;
    [key: string]: unknown;
}

export interface ApiConversation {
    _id: string;
    business: string | ApiConversationBusiness;
    customer: string | ApiConversationCustomer;
    channel: string;
    status: string;
    lastMessageAt?: string;
    lastMessagePreview?: string;
    disable_ai_agent?: boolean;
    createdAt: string;
    updatedAt: string;
    messages: ApiMessage[];
    [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Send message input (POST /conversations/:id/messages)
// ---------------------------------------------------------------------------

export interface SendConversationMessageInput {
    /** Message text (max 10000 characters). */
    content: string;
    /** `inbound` or `outbound`. Default: `outbound`. */
    direction?: "inbound" | "outbound";
    /** e.g. `{ kind: "user", ref: "<userId>", label: "Jane (Staff)" }`. */
    sender?: {
        kind?: string;
        ref?: string;
        label?: string;
    };
}
