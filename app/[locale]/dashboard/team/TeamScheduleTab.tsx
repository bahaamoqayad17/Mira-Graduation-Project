"use client";

import TeamCalendarView from "@/components/dashboard/TeamCalendarView";
import type { TeamMemberSchedule } from "./types";

export default function TeamScheduleTab({
  teamMembers,
}: {
  teamMembers: TeamMemberSchedule[];
}) {
  return <TeamCalendarView teamMembers={teamMembers} />;
}
