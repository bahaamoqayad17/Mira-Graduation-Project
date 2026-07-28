"use client";

import { useCallback, useMemo } from "react";
import WaitlistClient from "@/app/[locale]/dashboard/waitlist/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import {
  getDemoBusinessCustomers,
  getDemoBusinessServices,
  getDemoBusinessTeamMembers,
  getDemoBusinessWaitlistEntries,
} from "@/lib/demo/live-adapters";
import type { ApiWaitlistEntry, WaitlistStatus } from "@/types/waitlist";

export default function DemoBusinessWaitlistClient() {
  const { session, hydrated, updateSession } = useDemoStore();

  const data = useMemo(() => {
    if (!hydrated || !session) return null;
    return {
      entries: getDemoBusinessWaitlistEntries(session.business),
      customers: getDemoBusinessCustomers(session.business),
      services: getDemoBusinessServices(session.business),
      teamMembers: getDemoBusinessTeamMembers(session.business),
    };
  }, [hydrated, session]);

  const handleUpdateStatus = useCallback(
    async (id: string, status: WaitlistStatus) => {
      updateSession((current) => ({
        ...current,
        business: {
          ...current.business,
          waitlist: current.business.waitlist.map((entry) =>
            entry.id === id
              ? {
                  ...entry,
                  status:
                    status === "waiting"
                      ? "active"
                      : status === "notified"
                        ? "matched"
                        : "filled",
                }
              : entry,
          ),
        },
      }));

      const next = data?.entries.find((entry) => entry._id === id);
      return next ? { ...next, status } satisfies ApiWaitlistEntry : undefined;
    },
    [data?.entries, updateSession],
  );

  const handleUpdateOrder = useCallback(
    async (id: string, order: number) => {
      updateSession((current) => {
        const nextWaitlist = [...current.business.waitlist];
        const currentIndex = nextWaitlist.findIndex((entry) => entry.id === id);
        if (currentIndex < 0) return current;
        const [moved] = nextWaitlist.splice(currentIndex, 1);
        nextWaitlist.splice(order, 0, moved);
        return {
          ...current,
          business: {
            ...current.business,
            waitlist: nextWaitlist,
          },
        };
      });
    },
    [updateSession],
  );

  const handleAddEntry = useCallback(
    async (input: { customer: string; service: string; provider?: string }) => {
      const now = new Date().toISOString();
      const entryId = `wait-demo-${Date.now()}`;

      updateSession((current) => ({
        ...current,
        business: {
          ...current.business,
          waitlist: [
            ...current.business.waitlist,
            {
              id: entryId,
              customerId: input.customer,
              serviceId: input.service,
              preferredProviderId: input.provider,
              preferredDateLabel: "Today",
              preferredWindow: "2:00 PM - 5:00 PM",
              status: "active",
              priority: 3,
            },
          ],
        },
      }));

      const customer = data?.customers.find((item) => item._id === input.customer);
      const service = data?.services.find((item) => item._id === input.service);
      const provider = input.provider
        ? data?.teamMembers.find((item) => item._id === input.provider)
        : null;

      return {
        _id: entryId,
        business: session?.business.business.id ?? "demo-business",
        customer: {
          _id: customer?._id ?? input.customer,
          name: customer?.name ?? "Guest",
          mobile_number: customer?.mobile_number ?? "",
          email: customer?.email,
        },
        service: {
          _id: service?._id ?? input.service,
          name: service?.name ?? "Service",
          price: service?.price ?? 0,
          durationMins: service?.durationMins ?? 45,
        },
        provider: provider
          ? {
              _id: provider._id,
              name: provider.user.name,
              email: provider.user.email,
            }
          : null,
        preferredDate: "2026-07-22",
        preferredTimeRanges: ["2:00 PM - 5:00 PM"],
        note: "Today - 2:00 PM - 5:00 PM",
        order: (data?.entries.length ?? 0) + 1,
        status: "waiting",
        createdAt: now,
        updatedAt: now,
      } satisfies ApiWaitlistEntry;
    },
    [data?.customers, data?.entries.length, data?.services, data?.teamMembers, session?.business.business.id, updateSession],
  );

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-2xl border border-border/70 bg-card/40" />
        <div className="h-80 rounded-2xl border border-border/70 bg-card/40" />
      </div>
    );
  }

  return (
    <WaitlistClient
      data={data.entries}
      availableCustomers={data.customers}
      availableServices={data.services}
      availableTeamMembers={data.teamMembers}
      onAddEntry={handleAddEntry}
      onUpdateEntryStatus={handleUpdateStatus}
      onUpdateEntryOrder={handleUpdateOrder}
    />
  );
}
