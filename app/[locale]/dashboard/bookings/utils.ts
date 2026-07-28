import { ApiBooking } from "@/types/booking";

export interface DisplayBooking {
  id: string;
  customer: string;
  service: string;
  time: string;
  duration: number;
  status: string;
  price: number;
  startAt: string; // Keep original ISO datetime for filtering
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
}

const FALLBACK_CUSTOMER_NAME = "Unknown customer";
const FALLBACK_SERVICE_NAME = "Unknown service";

const formatBookingTime = (startAt: string) => {
  const startDate = new Date(startAt);

  if (Number.isNaN(startDate.getTime())) {
    return "";
  }

  const hours12 = startDate.getHours() % 12 || 12;
  const ampm = startDate.getHours() >= 12 ? "PM" : "AM";
  const minutes = startDate.getMinutes().toString().padStart(2, "0");

  return `${hours12}:${minutes} ${ampm}`;
};

// Transform API booking to display format
export function transformBooking(booking: ApiBooking): DisplayBooking {
  return {
    id: booking._id,
    customer: booking.customer?.name || FALLBACK_CUSTOMER_NAME,
    service: booking.service?.name || FALLBACK_SERVICE_NAME,
    time: formatBookingTime(booking.startAt),
    duration: booking.durationMins ?? booking.service?.durationMins ?? 0,
    status: booking.status,
    price: booking.amount ?? booking.service?.price ?? 0,
    startAt: booking.startAt, // Keep for date filtering
    checkedInAt: booking.checkedInAt ?? null,
    checkedOutAt: booking.checkedOutAt ?? null,
  };
}

// Transform array of API bookings to display format
export function transformBookings(bookings: ApiBooking[]): DisplayBooking[] {
  return bookings
    .filter((booking) => !Number.isNaN(new Date(booking.startAt).getTime()))
    .map(transformBooking)
    .sort((a, b) => {
      return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
    });
}
