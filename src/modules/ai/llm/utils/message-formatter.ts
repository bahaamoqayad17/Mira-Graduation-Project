import { LLMMessage } from '../interfaces/llm-message.interface';

type AvailabilitySlot = {
  startTime?: string | null;
  endTime?: string | null;
  available?: boolean;
  providerName?: string | null;
  multiProvider?: boolean;
  serviceSlots?: AvailabilityServiceSlot[];
};

type AvailabilityServiceSlot = {
  serviceName?: string | null;
  providerName?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  startAt?: string | null;
  endAt?: string | null;
};

type AvailabilityDay = {
  date?: string;
  slots?: AvailabilitySlot[];
};

type NormalizedAvailabilitySlot = {
  startTime: string;
  endTime?: string;
  providerName?: string;
  multiProvider?: boolean;
  serviceSlots?: AvailabilityServiceSlot[];
};

export class MessageFormatter {
  static toOpenRouterFormat(messages: LLMMessage[]): Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
    name?: string;
  }> {
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
      ...(msg.name ? { name: msg.name } : {}),
    }));
  }

  static formatToolResult(toolName: string, result: any): string {
    if (!result.success) {
      return `Error: ${result.error || 'Unknown error'}`;
    }

    if (toolName === 'get_availability') {
      return this.formatAvailabilityToolResult(result.data);
    }

    return JSON.stringify(result.data);
  }

  private static formatAvailabilityToolResult(data: unknown): string {
    if (!data || typeof data !== 'object') {
      return JSON.stringify(data);
    }

    const asRecord = data as Record<string, unknown>;
    const days = Array.isArray(asRecord.days)
      ? (asRecord.days as AvailabilityDay[])
      : undefined;

    if (days && days.length > 0) {
      const renderedDays = days
        .map((day) => this.renderAvailabilityDay(day))
        .filter(Boolean);

      if (renderedDays.length > 0) {
        return [
          'Only the following dates have real openings. Omitted dates must not be mentioned.',
          'The exact openings below are the live source of truth.',
          ...renderedDays,
        ].join('\n');
      }
    }

    const date =
      typeof asRecord.date === 'string' ? (asRecord.date as string) : undefined;
    const slots = Array.isArray(asRecord.slots)
      ? (asRecord.slots as AvailabilitySlot[])
      : undefined;
    if (date && slots) {
      const renderedDay = this.renderAvailabilityDay({ date, slots });
      if (renderedDay) {
        return [
          'Only the following dates have real openings. Omitted dates must not be mentioned.',
          'The exact openings below are the live source of truth.',
          renderedDay,
        ].join('\n');
      }
      return JSON.stringify(data);
    }

    return JSON.stringify(data);
  }

  private static renderAvailabilityDay(
    day: AvailabilityDay,
  ): string | undefined {
    const date = typeof day.date === 'string' ? day.date : undefined;
    const slots = Array.isArray(day.slots) ? day.slots : [];
    const availableSlots: NormalizedAvailabilitySlot[] = [];

    for (const slot of slots) {
      if (slot.available === false || typeof slot.startTime !== 'string') {
        continue;
      }

      availableSlots.push({
        startTime: slot.startTime,
        endTime: typeof slot.endTime === 'string' ? slot.endTime : undefined,
        providerName: this.cleanText(slot.providerName),
        multiProvider: slot.multiProvider,
        serviceSlots: Array.isArray(slot.serviceSlots)
          ? slot.serviceSlots
          : undefined,
      });
    }

    if (!date || availableSlots.length === 0) {
      return undefined;
    }

    const providerNames = this.collectProviderNames(availableSlots);
    const singleProviderName =
      providerNames.length === 1 ? providerNames[0] : undefined;
    const label = singleProviderName
      ? `${this.formatDateLabel(date)} (Provider: ${singleProviderName})`
      : this.formatDateLabel(date);
    const detail = this.formatExactAvailabilityWindows(
      availableSlots,
      singleProviderName,
    );
    if (!detail.length) {
      return undefined;
    }

    return `${label}: ${detail.join(', ')}`;
  }

  private static formatExactAvailabilityWindows(
    slots: NormalizedAvailabilitySlot[],
    singleProviderName?: string,
  ): string[] {
    const sorted = [...slots].sort((a, b) =>
      a.startTime.localeCompare(b.startTime),
    );

    if (this.hasProviderDetails(sorted) && !singleProviderName) {
      return sorted.map((slot) => this.renderDetailedAvailabilitySlot(slot));
    }

    return sorted.map((slot) => this.to12Hour(slot.startTime));
  }

  private static renderDetailedAvailabilitySlot(
    slot: NormalizedAvailabilitySlot,
  ): string {
    const time = slot.endTime
      ? `${this.to12Hour(slot.startTime)} to ${this.to12Hour(slot.endTime)}`
      : this.to12Hour(slot.startTime);
    const serviceDetails = this.renderServiceSlotDetails(slot.serviceSlots);

    if (serviceDetails.length > 0) {
      return `${time} (${serviceDetails.join('; ')})`;
    }

    return slot.providerName ? `${time} By ${slot.providerName}` : time;
  }

  private static renderServiceSlotDetails(
    serviceSlots?: AvailabilityServiceSlot[],
  ): string[] {
    if (!Array.isArray(serviceSlots)) {
      return [];
    }

    return serviceSlots
      .map((serviceSlot) => {
        const serviceName = this.cleanText(serviceSlot.serviceName);
        const providerName = this.cleanText(serviceSlot.providerName);
        const startTime = this.cleanText(serviceSlot.startTime);
        const endTime = this.cleanText(serviceSlot.endTime);
        const time =
          startTime && endTime
            ? ` ${this.to12Hour(startTime)} to ${this.to12Hour(endTime)}`
            : '';

        if (serviceName && providerName) {
          return `${serviceName} By ${providerName}${time}`;
        }

        if (serviceName) {
          return `${serviceName}${time}`;
        }

        if (providerName) {
          return `Provider: ${providerName}${time}`;
        }

        return undefined;
      })
      .filter((value): value is string => Boolean(value));
  }

  private static collectProviderNames(
    slots: NormalizedAvailabilitySlot[],
  ): string[] {
    const names = new Set<string>();

    for (const slot of slots) {
      const providerName = this.cleanText(slot.providerName);
      if (providerName) {
        names.add(providerName);
      }

      for (const serviceSlot of slot.serviceSlots ?? []) {
        const serviceProviderName = this.cleanText(serviceSlot.providerName);
        if (serviceProviderName) {
          names.add(serviceProviderName);
        }
      }
    }

    return Array.from(names);
  }

  private static hasProviderDetails(slots: NormalizedAvailabilitySlot[]) {
    return slots.some(
      (slot) =>
        Boolean(this.cleanText(slot.providerName)) ||
        (slot.serviceSlots ?? []).some((serviceSlot) =>
          Boolean(this.cleanText(serviceSlot.providerName)),
        ),
    );
  }

  private static cleanText(value: unknown): string | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }

    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }

  private static formatDateLabel(date: string): string {
    const parsed = new Date(`${date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      return date;
    }

    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    }).format(parsed);
  }

  private static to12Hour(value: string): string {
    const [hourString, minuteString] = value.split(':');
    const hour = Number(hourString);
    const minute = Number(minuteString);
    if (Number.isNaN(hour) || Number.isNaN(minute)) {
      return value;
    }

    const period = hour >= 12 ? 'pm' : 'am';
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${hour12}:${String(minute).padStart(2, '0')}${period}`;
  }
}
