import {
  getProviderBookings,
  getProviderBookingsSummary,
  getProviderBusinesses,
  getProviderDashboardOverview,
} from "@/actions/provider";
import { mapProviderSchedulePageData } from "@/lib/provider/live-mappers";
import Client from "./client";

const getCurrentMonthRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const toDate = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  return {
    from: toDate(start),
    to: toDate(end),
    today: toDate(now),
  };
};

export default async function ProviderSchedulePage() {
  const { from, to, today } = getCurrentMonthRange();

  const [businessesResult, overviewResult, summaryResult, bookingsResult] =
    await Promise.all([
      getProviderBusinesses(),
      getProviderDashboardOverview(today),
      getProviderBookingsSummary({ from, to, view: "range" }),
      getProviderBookings({ from, to, limit: 200 }),
    ]);

  const warning = [
    !businessesResult.success ? businessesResult.error : null,
    !overviewResult.success ? overviewResult.error : null,
    !summaryResult.success ? summaryResult.error : null,
    !bookingsResult.success ? bookingsResult.error : null,
  ]
    .filter(Boolean)
    .join(" ");

  const data =
    businessesResult.success &&
    overviewResult.success &&
    summaryResult.success &&
    bookingsResult.success
      ? mapProviderSchedulePageData({
          businesses: businessesResult.data,
          overview: overviewResult.data,
          summary: summaryResult.data,
          bookings: bookingsResult.data.data,
          warning: warning || undefined,
        })
      : mapProviderSchedulePageData({
          businesses: businessesResult.success ? businessesResult.data : [],
          overview: overviewResult.success
            ? overviewResult.data
            : {
                business: {
                  id: "",
                  name: "Provider schedule",
                  timezone: "UTC",
                  currency: "USD",
                },
                provider: {
                  memberId: "",
                  displayName: "Provider",
                },
                stats: {
                  appointmentsToday: 0,
                  completedRevenueToday: 0,
                  projectedRevenueToday: 0,
                  openSlotsToday: 0,
                  guestCount: 0,
                  providerWaitlistCount: 0,
                  unassignedEligibleWaitlistCount: 0,
                },
                todayCalendar: {
                  businessHours: { open: "09:00", close: "18:00", enabled: true },
                  providerAvailability: {
                    startTime: "09:00",
                    endTime: "18:00",
                    breaks: [],
                  },
                  bookings: [],
                  openBlocks: [],
                  closedBlocks: [],
                },
              },
          summary: summaryResult.success
            ? summaryResult.data
            : {
                stats: {
                  completed: 0,
                  confirmedUpcoming: 0,
                  cancelled: 0,
                  waitlist: 0,
                },
                revenue: { completed: 0, projected: 0 },
                days: [],
              },
          bookings: bookingsResult.success ? bookingsResult.data.data : [],
          warning:
            warning || "Live provider schedule data is not available yet.",
        });

  return <Client data={data} />;
}
