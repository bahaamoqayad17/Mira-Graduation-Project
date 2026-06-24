import { getAvailability } from "@/actions/availability-actions";
import AvailabilityClient from "./client";

export default async function AvailabilityPage() {
  const result = await getAvailability();

  if (result.error) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{result.error}</p>
        </div>
      </div>
    );
  }

  // If no data exists, create default structure
  const defaultData = {
    business: "",
    weekly: [
      { day: 0, enabled: false, open: "09:00", close: "17:00", breaks: [] },
      { day: 1, enabled: true, open: "09:00", close: "17:00", breaks: [] },
      { day: 2, enabled: true, open: "09:00", close: "17:00", breaks: [] },
      { day: 3, enabled: true, open: "09:00", close: "17:00", breaks: [] },
      { day: 4, enabled: true, open: "09:00", close: "17:00", breaks: [] },
      { day: 5, enabled: true, open: "09:00", close: "17:00", breaks: [] },
      { day: 6, enabled: false, open: "09:00", close: "17:00", breaks: [] },
    ],
  };

  return (
    <AvailabilityClient initialData={result.data || defaultData} />
  );
}
