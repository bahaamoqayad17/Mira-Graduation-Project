export interface ApiBreak {
    label: string;
    start: string; // "12:00"
    end: string; // "13:00"
}

export interface ApiDaySchedule {
    day: number; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    enabled: boolean;
    open: string; // "09:00"
    close: string; // "17:00"
    breaks: ApiBreak[];
}

export interface ApiAvailability {
    business: string; // ObjectId
    weekly: ApiDaySchedule[];
}

// Frontend-friendly interfaces
export interface Break {
    id: string;
    name: string;
    startTime: string;
    endTime: string;
}

export interface DaySchedule {
    enabled: boolean;
    openTime: string;
    closeTime: string;
    breaks: Break[];
}

// Day mapping: API day number to UI day key
export const DAY_NUMBER_TO_KEY: Record<number, string> = {
    0: "Sun", // Sunday
    1: "Mon", // Monday
    2: "Tue", // Tuesday
    3: "Wed", // Wednesday
    4: "Thu", // Thursday
    5: "Fri", // Friday
    6: "Sat", // Saturday
};

export const DAY_KEY_TO_NUMBER: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
};
