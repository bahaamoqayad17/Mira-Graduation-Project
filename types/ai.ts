export interface Message {
    id: number;
    type: "user" | "ai";
    text: string;
    timestamp: Date;
}

export interface TrainingExample {
    id: number;
    userMessage: string;
    expectedResponse: string;
    isVectorized: boolean;
}

export interface FeedbackDialog {
    isOpen: boolean;
    message: Message | null;
    previousUserMessage: Message | null;
}

export type AiTrainingCustomer = {
    _id: string;
    name: string;
    email?: string;
    mobile_number?: string;
};

export interface AiTrainingMessage {
    id: string;
    type: string;
    userMessage: string;
    originalResponse?: string;
    preferredResponse: string;
    createdAt: string;
    /** Whether this message is already vectorized (from API). */
    vectorized?: boolean;
}

export type AiTone = "professional" | "friendly" | "casual" | "custom" | "empathetic" | "confident" | "playful" | "direct" | "persuasive" | "neutral";

export type AiResponseLength = "short" | "medium" | "long";

export interface AiSettings {
    id?: string;
    tone: AiTone;
    responseLength: AiResponseLength;
    useEmojis: boolean;
    alwaysGreetByName: boolean;
    askForPaymentBeforeConfirm: boolean;
    customPrompt?: string;
    greetingMessage?: string;
    fallbackMessage?: string;
    createdAt?: string;
    updatedAt?: string;
}

/** Default greeting and fallback messages per tone. Used when tone changes or when empty. */
export const TONE_DEFAULT_MESSAGES: Record<
    AiTone,
    { greetingMessage: string; fallbackMessage: string }
> = {
    professional: {
        greetingMessage:
            "Hello. Thank you for contacting us. How may I assist you today?",
        fallbackMessage:
            "I'm not able to help with that at the moment. A team member will follow up with you shortly.",
    },
    friendly: {
        greetingMessage:
            "Hi there! Thanks for reaching out. How can I help you today?",
        fallbackMessage:
            "I'm not sure how to help with that—let me have someone from our team get back to you soon!",
    },
    casual: {
        greetingMessage: "Hey! What can I do for you?",
        fallbackMessage:
            "That's a bit outside my wheelhouse. Someone from the team will reach out to you.",
    },
    custom: {
        greetingMessage: "",
        fallbackMessage: "",
    },
    empathetic: {
        greetingMessage:
            "Hello. I'm here to help and I want to make sure we get this right for you. What can I do for you today?",
        fallbackMessage:
            "I hear you, and I want to make sure you get the right support. A team member will reach out to you shortly.",
    },
    confident: {
        greetingMessage:
            "Hello. I'm here to help you with confidence. How can I assist you today?",
        fallbackMessage:
            "I've noted your request. A specialist from our team will follow up with you shortly.",
    },
    playful: {
        greetingMessage:
            "Hey there! Ready to help—what's on your mind today?",
        fallbackMessage:
            "Hmm, that one's a bit above my pay grade! Someone from the team will get back to you soon.",
    },
    direct: {
        greetingMessage: "Hello. How can I help you?",
        fallbackMessage:
            "I can't assist with that. A team member will follow up.",
    },
    persuasive: {
        greetingMessage:
            "Hello! Great to hear from you. How can I help you get started today?",
        fallbackMessage:
            "I'd love to help you with that. A team member will reach out to make sure you're all set.",
    },
    neutral: {
        greetingMessage: "Hello. How may I assist you?",
        fallbackMessage:
            "That request will need to be handled by our team. Someone will follow up with you.",
    },
};
