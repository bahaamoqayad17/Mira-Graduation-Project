import Client from "./client";
import { getBookings } from "@/actions/booking-actions";
import { getAvailability } from "@/actions/availability-actions";
import { transformBookings } from "./utils";
import { format } from "date-fns";
import { getTranslations } from "next-intl/server";

export default async function BookingsPage() {
  const t = await getTranslations("DashboardBookings.errors");

  // Fetch all bookings and availability in parallel
  const [bookingsResult, availabilityResult] = await Promise.all([
    getBookings(),
    getAvailability(),
  ]);

  if (bookingsResult.error) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{t("failedToLoad")}</p>
        </div>
      </div>
    );
  }

  // Transform all bookings on the server
  const transformedBookings = transformBookings(bookingsResult.data || []);

  // Get today's date for initial selected date
  const today = new Date();
  const dateString = format(today, "yyyy-MM-dd");

  return (
    <Client
      initialData={transformedBookings}
      initialDate={dateString}
      availability={availabilityResult.success ? availabilityResult.data : null}
    />
  );
}
