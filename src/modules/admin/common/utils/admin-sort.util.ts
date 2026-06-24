export function normalizeAdminSortDirection(
  direction?: string,
): 1 | -1 {
  return direction === 'asc' ? 1 : -1;
}
