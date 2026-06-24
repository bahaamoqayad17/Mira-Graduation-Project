export type AdminDateRange = {
  from?: Date;
  to?: Date;
};

export function normalizeAdminDateRange(
  range: AdminDateRange,
): AdminDateRange {
  if (range.from && range.to && range.from > range.to) {
    return {
      from: range.to,
      to: range.from,
    };
  }

  return range;
}
