"use client";

import { useCallback, useMemo, useState } from "react";
import CustomersClient from "@/app/[locale]/dashboard/customers/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoBusinessCustomers } from "@/lib/demo/live-adapters";
import type { ApiCustomer } from "@/types/customer";

export default function DemoBusinessCustomersClient() {
  const { session, hydrated, updateSession } = useDemoStore();
  const [notesByCustomerId, setNotesByCustomerId] = useState<Record<string, string>>({});

  const customers = useMemo(() => {
    if (!hydrated || !session) return [];
    return getDemoBusinessCustomers(session.business).map((customer) => ({
      ...customer,
      notes: notesByCustomerId[customer._id] ?? "",
    }));
  }, [hydrated, notesByCustomerId, session]);

  const handleCreateCustomer = useCallback(
    async (input: {
      name: string;
      mobile_number: string;
      email: string;
      vip: boolean;
    }) => {
      const customerId = `cust-demo-${Date.now()}`;
      const now = new Date().toISOString();

      updateSession((current) => ({
        ...current,
        business: {
          ...current.business,
          customers: [
            ...current.business.customers,
            {
              id: customerId,
              name: input.name,
              phone: input.mobile_number,
              lastVisitAt: now,
              totalSpent: 0,
              visits: 0,
            },
          ],
        },
      }));

      return {
        _id: customerId,
        business: {
          _id: session?.business.business.id ?? "demo-business",
          name: session?.business.business.name ?? "Demo Business",
        },
        name: input.name,
        mobile_number: input.mobile_number,
        email: input.email,
        vip: input.vip,
        tags: input.vip ? ["VIP"] : [],
        preferences: [],
        stripe: {
          customerId: `cus_${customerId}`,
          defaultPaymentMethodId: "pm_demo_visa",
          brand: "visa",
          last4: "4242",
        },
        totalAmountSpent: 0,
        lastVisit: now,
        totalVisits: 0,
        bookings: [],
        createdAt: now,
        updatedAt: now,
      } satisfies ApiCustomer;
    },
    [session?.business.business.id, session?.business.business.name, updateSession],
  );

  const handleUpdateCustomer = useCallback(
    async (
      customerId: string,
      input: {
        name: string;
        mobile_number: string;
        email: string;
        vip: boolean;
      },
    ) => {
      updateSession((current) => ({
        ...current,
        business: {
          ...current.business,
          customers: current.business.customers.map((customer) =>
            customer.id === customerId
              ? {
                  ...customer,
                  name: input.name,
                  phone: input.mobile_number,
                }
              : customer,
          ),
        },
      }));

      const currentCustomer = customers.find((customer) => customer._id === customerId);
      if (!currentCustomer) return;

      return {
        ...currentCustomer,
        name: input.name,
        mobile_number: input.mobile_number,
        email: input.email,
        vip: input.vip,
      } satisfies ApiCustomer;
    },
    [customers, updateSession],
  );

  const handleDeleteCustomer = useCallback(
    async (customerId: string) => {
      updateSession((current) => ({
        ...current,
        business: {
          ...current.business,
          customers: current.business.customers.filter(
            (customer) => customer.id !== customerId,
          ),
          bookings: current.business.bookings.filter(
            (booking) => booking.customerId !== customerId,
          ),
          conversations: current.business.conversations.filter(
            (conversation) => conversation.customerId !== customerId,
          ),
          waitlist: current.business.waitlist.filter(
            (entry) => entry.customerId !== customerId,
          ),
        },
      }));
    },
    [updateSession],
  );

  const handleSaveNotes = useCallback(async (customerId: string, notes: string) => {
    setNotesByCustomerId((current) => ({
      ...current,
      [customerId]: notes,
    }));

    const currentCustomer = customers.find((customer) => customer._id === customerId);
    if (!currentCustomer) return;

    return {
      ...currentCustomer,
      notes,
    };
  }, [customers]);

  if (!hydrated || !session) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-2xl border border-border/70 bg-card/40" />
        <div className="h-80 rounded-2xl border border-border/70 bg-card/40" />
      </div>
    );
  }

  return (
    <CustomersClient
      data={customers}
      onCreateCustomer={handleCreateCustomer}
      onUpdateCustomer={handleUpdateCustomer}
      onDeleteCustomer={handleDeleteCustomer}
      onSaveCustomerNotes={handleSaveNotes}
    />
  );
}
