type DateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

export function getDatePartsInTimezone(
  date: Date,
  timezone: string,
): DateParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const pick = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');

  return {
    year: pick('year'),
    month: pick('month'),
    day: pick('day'),
    hour: pick('hour'),
    minute: pick('minute'),
    second: pick('second'),
  };
}

export function getTimezoneOffsetMs(date: Date, timezone: string): number {
  const parts = getDatePartsInTimezone(date, timezone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );

  return asUtc - date.getTime();
}

export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timezone: string,
): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const offset = getTimezoneOffsetMs(new Date(utcGuess), timezone);
  return new Date(utcGuess - offset);
}

export function getBusinessLocalDateString(
  date: Date,
  timezone: string,
): string {
  const parts = getDatePartsInTimezone(date, timezone);
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

export function getDayRangeForLocalDate(
  localDate: string,
  timezone: string,
): { start: Date; end: Date } {
  const [year, month, day] = localDate.split('-').map(Number);
  return {
    start: zonedTimeToUtc(year, month, day, 0, 0, 0, timezone),
    end: zonedTimeToUtc(year, month, day + 1, 0, 0, 0, timezone),
  };
}

export function getCurrentWeekRange(
  date: Date,
  timezone: string,
): { start: Date; end: Date } {
  const parts = getDatePartsInTimezone(date, timezone);
  const weekdayLabel = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    weekday: 'short',
  }).format(date);

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const dayIndex = weekdayMap[weekdayLabel] ?? 0;

  return {
    start: zonedTimeToUtc(
      parts.year,
      parts.month,
      parts.day - dayIndex,
      0,
      0,
      0,
      timezone,
    ),
    end: zonedTimeToUtc(
      parts.year,
      parts.month,
      parts.day - dayIndex + 7,
      0,
      0,
      0,
      timezone,
    ),
  };
}

export function resolveProviderDateRange(
  timezone: string,
  options: {
    from?: string;
    to?: string;
    fallback?: 'day' | 'week' | 'range';
  },
): { from: Date; to: Date } {
  if (options.from || options.to) {
    const fromDate = options.from
      ? getDayRangeForLocalDate(options.from, timezone).start
      : new Date('1970-01-01T00:00:00.000Z');
    const toDate = options.to
      ? getDayRangeForLocalDate(options.to, timezone).end
      : new Date('9999-12-31T23:59:59.999Z');

    return { from: fromDate, to: toDate };
  }

  if (options.fallback === 'day') {
    const today = getBusinessLocalDateString(new Date(), timezone);
    const range = getDayRangeForLocalDate(today, timezone);
    return { from: range.start, to: range.end };
  }

  const week = getCurrentWeekRange(new Date(), timezone);
  return { from: week.start, to: week.end };
}

export function localDateTimeToUtc(
  date: string,
  time: string,
  timezone: string,
): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return zonedTimeToUtc(year, month, day, hour, minute, 0, timezone);
}

export function getUtcDayFromLocalDate(localDate: string): number {
  return new Date(`${localDate}T00:00:00.000Z`).getUTCDay();
}

export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function addMinutes(value: string, minutesToAdd: number): string {
  const total = timeToMinutes(value) + minutesToAdd;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function maxTime(left: string, right: string): string {
  return timeToMinutes(left) >= timeToMinutes(right) ? left : right;
}

export function minTime(left: string, right: string): string {
  return timeToMinutes(left) <= timeToMinutes(right) ? left : right;
}

export function formatDateLabel(localDate: string): string {
  const [year, month, day] = localDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toISOString().slice(0, 10);
}
